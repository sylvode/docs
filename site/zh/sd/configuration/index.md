---
title: 配置概览
description: 了解 SD 配置的工作方式，配置文件的存储位置，以及如何使用 sd config 命令查看、修改和重置设置。
---
# 配置概览

SD 将所有配置存储在单个 JSON 文件 `~/.sd/config.json` 中。该文件在首次运行时自动创建，并使用合理的默认值。你可以通过 `sd config` 命令或直接编辑 JSON 文件来查看、修改和重置配置。

## 配置文件位置

| 平台 | 默认路径 |
|------|----------|
| Linux / macOS | `~/.sd/config.json` |
| Windows | `%USERPROFILE%\.sd\config.json` |
| 自定义 | `--data-dir /path/to/dir`（全局 CLI 参数） |

`--data-dir` 全局参数可以覆盖默认位置。设置后，配置文件从 `<data-dir>/config.json` 读取。

```bash
# 使用自定义数据目录
sd --data-dir /opt/sd config show
```

## `sd config` 命令

### 查看当前配置

显示所有当前设置，包括配置文件路径：

```bash
sd config show
```

输出：

```
Current Configuration
  File: /home/user/.sd/config.json

{
  "scan": {
    "max_file_size": 104857600,
    "threads": null,
    "timeout_per_file_ms": 30000,
    "scan_archives": true,
    "max_archive_depth": 3,
    "heuristic_threshold": 60,
    "exclude_paths": []
  },
  "monitor": {
    "block_mode": false,
    "channel_capacity": 4096
  },
  "update_server_url": null,
  "quarantine": {
    "auto_quarantine": false,
    "max_vault_size_mb": 1024
  }
}
```

### 设置配置值

使用点分隔符号设置任意配置键。值会自动解析为适当的 JSON 类型（布尔值、整数、浮点数、数组、对象或字符串）。

```bash
sd config set <key> <value>
```

示例：

```bash
# 设置最大文件大小为 200 MiB
sd config set scan.max_file_size 209715200

# 设置扫描线程数为 8
sd config set scan.threads 8

# 启用自动隔离
sd config set quarantine.auto_quarantine true

# 设置启发式阈值为 50（更灵敏）
sd config set scan.heuristic_threshold 50

# 以 JSON 数组格式添加排除路径
sd config set scan.exclude_paths '["*.log", "/proc", "/sys"]'

# 更改更新服务器 URL
sd config set update_server_url "https://custom-update.example.com/v1"
```

输出：

```
OK Set scan.max_file_size = 209715200 (was 104857600)
```

::: tip
嵌套键使用点分隔符号。例如，`scan.max_file_size` 会导航到 `scan` 对象内并设置 `max_file_size` 字段。如果中间对象不存在，会自动创建。
:::

### 重置为默认值

将所有配置恢复为出厂默认值：

```bash
sd config reset
```

输出：

```
OK Configuration reset to defaults.
```

::: warning
重置配置不会删除签名数据库、YARA 规则或已隔离的文件。它只会将 `config.json` 文件重置为默认值。
:::

## 配置分类

配置分为四个主要部分：

| 部分 | 用途 |
|------|------|
| `scan.*` | 文件扫描行为：文件大小限制、线程数、超时、压缩包、启发式分析 |
| `monitor.*` | 实时监控：拦截模式、事件通道容量 |
| `quarantine.*` | 隔离区：自动隔离、最大存储空间 |
| `update_server_url` | 签名更新服务器地址 |

关于每个配置键的完整参考、类型、默认值和说明，请参阅[配置参考](#reference)。

## 默认配置

首次运行时，SD 会生成以下默认配置：

```json
{
  "scan": {
    "max_file_size": 104857600,
    "threads": null,
    "timeout_per_file_ms": 30000,
    "scan_archives": true,
    "max_archive_depth": 3,
    "heuristic_threshold": 60,
    "exclude_paths": []
  },
  "monitor": {
    "block_mode": false,
    "channel_capacity": 4096
  },
  "update_server_url": null,
  "quarantine": {
    "auto_quarantine": false,
    "max_vault_size_mb": 1024
  }
}
```

关键默认值：

- **最大文件大小：** 100 MiB（超过此大小的文件将被跳过）
- **线程数：** `null`（根据 CPU 核心数自动检测）
- **超时：** 每个文件 30 秒
- **压缩包：** 扫描压缩包，最多 3 层嵌套
- **启发式阈值：** 60（60 分以上 = 恶意，30-59 分 = 可疑）
- **拦截模式：** 禁用（监控会报告但不会阻止文件访问）
- **自动隔离：** 禁用（威胁会被报告但文件不会被移动）
- **隔离区大小限制：** 1024 MiB

## 直接编辑配置文件

你也可以使用任何文本编辑器直接编辑 `~/.sd/config.json`。SD 在每个命令开始时读取该文件，因此修改会立即生效。

```bash
# 使用编辑器打开
$EDITOR ~/.sd/config.json
```

请确保文件是合法的 JSON。如果格式有误，SD 会回退到默认值并输出警告。

## 数据目录结构

```
~/.sd/
  config.json       # 引擎配置
  signatures/       # LMDB 哈希签名数据库
  yara/             # 编译后的 YARA 规则文件
  quarantine/       # AES-256-GCM 加密隔离区
  adblock/          # 广告拦截过滤列表和日志
  plugins/          # WASM 插件目录
  audit/            # 扫描审计日志（JSONL）
  sd.pid        # 守护进程 PID 文件（运行时存在）
```

## 后续步骤

- 查阅[配置参考](#reference)了解每个键的类型和默认值
- 了解[扫描功能](/zh/sd/scanning/#file-scan)以理解配置如何影响扫描
- 设置[实时监控](../realtime/)并配置 `monitor.block_mode`
- 配置[隔离区](/zh/sd/quarantine/)的自动隔离行为

---

## 配置参考 {#reference}

本页记录了 `~/.sd/config.json` 中的每个配置键。使用 `sd config set <key> <value>` 修改任意设置，或直接编辑 JSON 文件。

### 扫描设置 (`scan.*`)

控制扫描引擎处理文件方式的设置。

| 键 | 类型 | 默认值 | 说明 |
|----|------|--------|------|
| `scan.max_file_size` | `integer` | `104857600`（100 MiB） | 最大文件大小（字节）。超过此值的文件在扫描时将被跳过。设为 `0` 可取消限制（不推荐）。 |
| `scan.threads` | `integer \| null` | `null`（自动） | 并行扫描线程数。为 `null` 时，SD 使用逻辑 CPU 核心数。设置特定数值可限制或增加并行度。 |
| `scan.timeout_per_file_ms` | `integer` | `30000`（30 秒） | 扫描单个文件允许的最大时间（毫秒）。超时后文件标记为错误，扫描继续处理下一个文件。 |
| `scan.scan_archives` | `boolean` | `true` | 是否递归进入压缩文件（ZIP、tar.gz、7z、RAR 等）扫描其内容。 |
| `scan.max_archive_depth` | `integer` | `3` | 递归压缩文件时的最大嵌套深度。例如，ZIP 中的 ZIP 中的 ZIP 需要深度 3。可防止 zip 炸弹攻击。 |
| `scan.heuristic_threshold` | `integer` | `60` | 将文件标记为**恶意**的最低启发式分数（0-100）。分数在 30 到此阈值之间的文件标记为**可疑**。降低此值会提高灵敏度，但可能产生更多误报。 |
| `scan.exclude_paths` | `string[]` | `[]` | 要从扫描中排除的 glob 模式或路径前缀列表。支持 `*`（任意字符）和 `?`（单个字符）通配符。 |

#### 示例

```bash
# 将最大文件大小增加到 500 MiB
sd config set scan.max_file_size 524288000

# 使用 4 个线程
sd config set scan.threads 4

# 将单文件超时增加到 60 秒
sd config set scan.timeout_per_file_ms 60000

# 禁用压缩包扫描
sd config set scan.scan_archives false

# 设置压缩包嵌套深度为 5
sd config set scan.max_archive_depth 5

# 降低启发式阈值以提高灵敏度
sd config set scan.heuristic_threshold 40

# 排除路径
sd config set scan.exclude_paths '["/proc", "/sys", "/dev", "*.log", "*.tmp"]'
```

### 监控设置 (`monitor.*`)

控制实时文件系统监控（`sd monitor` 和 `sd daemon`）的设置。

| 键 | 类型 | 默认值 | 说明 |
|----|------|--------|------|
| `monitor.block_mode` | `boolean` | `false` | 为 `true` 时，使用 fanotify 权限事件（仅 Linux）在请求进程读取恶意文件之前**阻止**访问。需要 root 权限。为 `false` 时，文件在创建/修改后扫描，威胁会被报告但不会被阻止。 |
| `monitor.channel_capacity` | `integer` | `4096` | 文件系统监视器与扫描器之间内部事件通道缓冲区大小。如果在高文件系统活动下看到 "channel full" 警告，请增加此值。 |

#### 示例

```bash
# 启用拦截模式（需要 root）
sd config set monitor.block_mode true

# 为繁忙服务器增加通道缓冲区
sd config set monitor.channel_capacity 16384
```

::: warning
拦截模式（`monitor.block_mode = true`）使用 Linux fanotify 权限事件。需要满足：
- root 权限
- Linux 内核启用了 `CONFIG_FANOTIFY_ACCESS_PERMISSIONS`
- SD 守护进程以 root 身份运行

在 macOS 和 Windows 上，拦截模式不可用，此设置将被忽略。
:::

### 更新设置

| 键 | 类型 | 默认值 | 说明 |
|----|------|--------|------|
| `update_server_url` | `string` | `null` | 签名更新服务器 URL。引擎通过 `<url>/manifest.json` 检查更新。可覆盖此值以使用私有镜像或离线更新服务器。 |

#### 示例

```bash
# 使用私有镜像
sd config set update_server_url "https://internal-mirror.example.com/sd/v1"

# 重置为官方服务器
sd config set update_server_url null
```

### 隔离区设置 (`quarantine.*`)

控制加密隔离区的设置。

| 键 | 类型 | 默认值 | 说明 |
|----|------|--------|------|
| `quarantine.auto_quarantine` | `boolean` | `false` | 为 `true` 时，扫描过程中自动将检测为**恶意**的文件移入隔离区。为 `false` 时，威胁会被报告但文件保留原位。 |
| `quarantine.max_vault_size_mb` | `integer` | `1024`（1 GiB） | 隔离区的最大总大小（MiB）。达到此限制后，无法隔离新文件，需先删除旧条目。 |

#### 示例

```bash
# 启用自动隔离
sd config set quarantine.auto_quarantine true

# 将隔离区大小增加到 5 GiB
sd config set quarantine.max_vault_size_mb 5120

# 禁用自动隔离（仅报告）
sd config set quarantine.auto_quarantine false
```

### 完整默认配置

供参考，以下是完整的默认配置：

```json
{
  "scan": {
    "max_file_size": 104857600,
    "threads": null,
    "timeout_per_file_ms": 30000,
    "scan_archives": true,
    "max_archive_depth": 3,
    "heuristic_threshold": 60,
    "exclude_paths": []
  },
  "monitor": {
    "block_mode": false,
    "channel_capacity": 4096
  },
  "update_server_url": null,
  "quarantine": {
    "auto_quarantine": false,
    "max_vault_size_mb": 1024
  }
}
```

### 值解析规则

使用 `sd config set` 时，值按以下顺序自动解析：

1. **布尔值** -- `true` 或 `false`
2. **空值** -- `null`
3. **整数** -- 例如 `42`、`104857600`
4. **浮点数** -- 例如 `3.14`
5. **JSON 数组/对象** -- 例如 `'["/proc", "*.log"]'`、`'{"key": "value"}'`
6. **字符串** -- 其他所有内容，例如 `"https://example.com"`

::: tip
设置数组或对象时，请用单引号包裹值以防止 shell 展开：
```bash
sd config set scan.exclude_paths '["*.log", "/proc", "/sys"]'
```
:::

### 相关命令

| 命令 | 说明 |
|------|------|
| `sd config show` | 显示当前配置 |
| `sd config set <key> <value>` | 设置配置值 |
| `sd config reset` | 重置所有设置为默认值 |
| `sd policy show` | 显示修复策略 |
| `sd policy set <key> <value>` | 设置修复策略值 |
| `sd policy reset` | 重置修复策略为默认值 |

### 后续步骤

- 返回[配置概览](/zh/sd/configuration/)查看总体介绍
- 了解 `scan.*` 设置如何影响[文件扫描](/zh/sd/scanning/#file-scan)
- 使用 `monitor.*` 设置配置[实时监控](../realtime/)
- 使用自动隔离配置[隔离区](/zh/sd/quarantine/)
