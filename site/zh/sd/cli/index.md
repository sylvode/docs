---
title: CLI 命令参考
description: 全部 27 个 sd CLI 子命令的完整参考，按类别组织，包含全局选项和快速使用示例。
---
# CLI 命令参考

`sd` 命令行界面提供 27 个子命令，分为 10 个类别。本页作为快速参考索引，每个命令都链接到其详细文档页面（如有）。

## 全局选项

以下参数可用于任意子命令：

| 参数 | 默认值 | 说明 |
|------|--------|------|
| `--log-level <LEVEL>` | `warn` | 日志详细程度：`trace`、`debug`、`info`、`warn`、`error` |
| `--data-dir <PATH>` | `~/.sd` | 签名、隔离区、配置和插件的基础数据目录 |
| `--help` | -- | 显示任意命令或子命令的帮助 |
| `--version` | -- | 显示引擎版本 |

```bash
# 启用调试日志
sd --log-level debug scan /tmp

# 使用自定义数据目录
sd --data-dir /opt/sd scan /home
```

## 扫描

按需文件和系统扫描命令。

| 命令 | 说明 |
|------|------|
| `sd scan <PATH>` | 扫描文件或目录以检测威胁 |
| `sd scan-memory` | 扫描运行中的进程内存（仅 Linux，需要 root） |
| `sd scan-usb [DEVICE]` | 扫描 USB/可移动设备 |
| `sd check-rootkit` | 检查 rootkit 指标（仅 Linux） |

```bash
# 递归扫描目录并自动隔离
sd scan /home --auto-quarantine

# 以 JSON 格式输出，便于自动化处理
sd scan /tmp --json

# 使用 4 线程扫描并生成 HTML 报告
sd scan /var --threads 4 --report /tmp/report.html

# 排除特定模式
sd scan /home --exclude "*.log" --exclude "/home/user/.cache"

# 扫描并自动修复（终止进程、隔离、清理持久化）
sd scan /tmp --remediate

# 扫描进程内存
sudo sd scan-memory
sudo sd scan-memory --pid 1234

# 扫描 USB 设备
sd scan-usb
sd scan-usb /dev/sdb1 --auto-quarantine

# 检查 rootkit
sudo sd check-rootkit
sudo sd check-rootkit --json
```

## 实时监控

持续文件系统监控和后台守护进程运行命令。

| 命令 | 说明 |
|------|------|
| `sd monitor <PATHS...>` | 启动实时文件系统监控 |
| `sd daemon [PATHS...]` | 作为后台守护进程运行，包含监控和自动更新 |

```bash
# 监控 /home 和 /tmp 的变更
sd monitor /home /tmp

# 以拦截模式监控（fanotify，需要 root）
sudo sd monitor /home --block

# 作为守护进程运行，使用默认路径（/home, /tmp）
sd daemon

# 守护进程使用自定义更新间隔（每 2 小时）
sd daemon /home /tmp /var --update-hours 2
```

## 隔离区管理

管理 AES-256-GCM 加密隔离区的命令。

| 命令 | 说明 |
|------|------|
| `sd quarantine list` | 列出所有已隔离的文件 |
| `sd quarantine restore <ID>` | 将已隔离的文件恢复到原始位置 |
| `sd quarantine delete <ID>` | 永久删除已隔离的文件 |
| `sd quarantine delete-all` | 永久删除所有已隔离的文件 |
| `sd quarantine stats` | 显示隔离区统计信息 |

```bash
# 列出已隔离的文件
sd quarantine list

# 恢复文件（使用 ID 的前 8 个字符）
sd quarantine restore a1b2c3d4

# 恢复到其他路径
sd quarantine restore a1b2c3d4 --to /tmp/recovered/

# 删除特定条目
sd quarantine delete a1b2c3d4

# 删除所有条目（需确认）
sd quarantine delete-all

# 跳过确认删除所有条目
sd quarantine delete-all --yes

# 查看隔离区统计
sd quarantine stats
```

## 签名管理

更新和导入威胁签名的命令。

| 命令 | 说明 |
|------|------|
| `sd update` | 检查并应用签名数据库更新 |
| `sd import <FILE>` | 从黑名单文件导入哈希签名 |
| `sd import-clamav <FILES...>` | 导入 ClamAV 签名文件（.cvd、.hdb、.hsb） |
| `sd info` | 显示引擎版本、签名状态和系统信息 |

```bash
# 更新签名
sd update

# 仅检查更新但不下载
sd update --check-only

# 强制重新下载
sd update --force

# 导入自定义哈希文件
sd import /path/to/hashes.txt

# 导入 ClamAV 签名
sd import-clamav main.cvd daily.cvd

# 显示引擎信息
sd info
```

## 配置

管理引擎配置和修复策略的命令。

| 命令 | 说明 |
|------|------|
| `sd config show` | 显示当前配置 |
| `sd config set <KEY> <VALUE>` | 设置配置值 |
| `sd config reset` | 重置配置为默认值 |
| `sd policy show` | 显示修复策略 |
| `sd policy set <KEY> <VALUE>` | 设置修复策略值 |
| `sd policy reset` | 重置修复策略为默认值 |

```bash
# 显示配置
sd config show

# 设置扫描线程数
sd config set scan.threads 8

# 重置为默认值
sd config reset

# 显示修复策略
sd policy show
```

详情请参阅[配置概览](/zh/sd/configuration/)和[配置参考](/zh/sd/configuration/#reference)。

## 定时扫描

通过 systemd 定时器或 cron 管理定期扫描的命令。

| 命令 | 说明 |
|------|------|
| `sd schedule add <PATH>` | 注册定期扫描任务 |
| `sd schedule remove` | 移除定时扫描任务 |
| `sd schedule status` | 显示当前定时扫描状态 |

```bash
# 安排每周扫描 /home
sd schedule add /home --frequency weekly

# 安排每日扫描
sd schedule add /var --frequency daily

# 可用频率：hourly, 4h, 12h, daily, weekly
sd schedule add /tmp --frequency 4h

# 移除定时任务
sd schedule remove

# 查看定时任务状态
sd schedule status
```

## 告警与 Webhook

配置 Webhook 和邮件告警通知的命令。

| 命令 | 说明 |
|------|------|
| `sd webhook list` | 列出已配置的 Webhook 端点 |
| `sd webhook add <NAME> <URL>` | 添加 Webhook 端点 |
| `sd webhook remove <NAME>` | 移除 Webhook 端点 |
| `sd webhook test` | 向所有 Webhook 发送测试告警 |
| `sd email-alert configure` | 配置 SMTP 邮件告警 |
| `sd email-alert test` | 发送测试告警邮件 |
| `sd email-alert send <NAME> <LEVEL> <PATH>` | 发送自定义告警邮件 |

```bash
# 添加 Slack webhook
sd webhook add my-slack https://hooks.slack.com/services/... --format slack

# 添加 Discord webhook
sd webhook add my-discord https://discord.com/api/webhooks/... --format discord

# 添加通用 webhook
sd webhook add my-webhook https://example.com/webhook

# 列出所有 webhook
sd webhook list

# 测试所有 webhook
sd webhook test

# 配置邮件告警
sd email-alert configure

# 测试邮件告警
sd email-alert test
```

## 网络防护

DNS 级广告和恶意域名拦截命令。

| 命令 | 说明 |
|------|------|
| `sd adblock enable` | 通过 hosts 文件启用广告拦截 |
| `sd adblock disable` | 禁用广告拦截 |
| `sd adblock sync` | 重新下载所有过滤列表 |
| `sd adblock stats` | 显示广告拦截引擎统计 |
| `sd adblock check <URL>` | 检查 URL/域名是否被拦截 |
| `sd adblock log` | 显示最近的拦截记录 |
| `sd adblock add <NAME> <URL>` | 添加自定义过滤列表 |
| `sd adblock remove <NAME>` | 移除过滤列表 |
| `sd dns-proxy` | 启动带过滤功能的本地 DNS 代理 |

```bash
# 启用广告拦截
sudo sd adblock enable

# 启动 DNS 代理
sudo sd dns-proxy --listen 127.0.0.1:53 --upstream 1.1.1.1:53
```

详情请参阅[广告拦截](/zh/sd/network/#adblock)和 [DNS 代理](/zh/sd/network/#dns-proxy)。

## 报告

| 命令 | 说明 |
|------|------|
| `sd report <OUTPUT>` | 从 JSON 扫描结果生成 HTML 报告 |

```bash
# 以 JSON 输出扫描，然后生成 HTML 报告
sd scan /home --json > results.json
sd report report.html --input results.json

# 或直接使用 --report 参数
sd scan /home --report /tmp/scan-report.html
```

## 系统

引擎维护、集成和自更新命令。

| 命令 | 说明 |
|------|------|
| `sd status` | 显示守护进程状态（运行中/已停止、PID、已拦截威胁） |
| `sd install-integration` | 安装文件管理器右键扫描集成 |
| `sd self-update` | 检查并应用引擎二进制更新 |

```bash
# 检查守护进程状态
sd status

# 安装桌面集成
sd install-integration

# 检查引擎更新
sd self-update --check-only

# 应用引擎更新
sd self-update
```

## 社区

社区威胁情报共享命令。

| 命令 | 说明 |
|------|------|
| `sd community status` | 显示社区共享配置 |
| `sd community enroll` | 将此设备注册到社区 API |
| `sd community disable` | 禁用社区共享 |

```bash
# 检查注册状态
sd community status

# 加入社区共享
sd community enroll

# 禁用共享（保留凭据）
sd community disable
```

## 后续步骤

- 从[快速入门指南](/zh/sd/getting-started/installation#quickstart)开始，5 分钟即可开始扫描
- 查阅[配置](/zh/sd/configuration/)自定义引擎行为
- 设置[实时监控](../realtime/)获得持续防护
- 了解[检测引擎](/zh/sd/detection/)流程

---

## WASM 插件开发 {#plugins}

SD 包含一个基于 [Wasmtime](https://wasmtime.dev/) 的插件系统，允许你使用任何可编译为 WebAssembly 的语言（Rust、Go、C、AssemblyScript 等）编写自定义扫描器来扩展检测引擎。插件在沙箱化的 WASM 环境中运行，具有可配置的资源限制。

### 架构

```
~/.sd/plugins/
  my-scanner/
    plugin.json          # 插件清单
    my_scanner.wasm      # 编译后的 WASM 模块
  another-plugin/
    plugin.json
    another_plugin.wasm
```

扫描引擎启动时，`PluginRegistry` 会遍历插件目录，加载每个包含 `plugin.json` 的子目录，编译 WASM 模块，并调用插件的 `on_load` 导出函数。扫描过程中，每个 `file_types` 和 `platforms` 与当前文件匹配的插件会依次被调用。

#### 执行流程

1. **发现** -- `PluginRegistry` 在 `~/.sd/plugins/` 中查找 `plugin.json` 文件
2. **编译** -- Wasmtime 使用燃料计量和内存限制编译 `.wasm` 模块
3. **初始化** -- 调用 `on_load()`；读取 `plugin_name()` 和 `plugin_version()`
4. **扫描** -- 对每个文件，使用文件数据调用 `scan(ptr, len) -> score`
5. **报告** -- 插件调用 `report_finding()` 注册威胁，或返回非零分数

### 插件清单 (`plugin.json`)

每个插件目录必须包含一个 `plugin.json`，用于描述插件及其沙箱约束：

```json
{
  "name": "Example Scanner",
  "version": "0.1.0",
  "author": "sd",
  "description": "Example plugin that detects MALICIOUS_MARKER string",
  "wasm_file": "example_plugin.wasm",
  "platforms": ["all"],
  "file_types": ["all"],
  "min_engine_version": "0.1.0",
  "permissions": {
    "network": false,
    "filesystem": false,
    "max_memory_mb": 64,
    "max_exec_ms": 5000
  }
}
```

#### 清单字段

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `name` | `string` | 是 | 插件的可读名称 |
| `version` | `string` | 是 | 插件的语义化版本 |
| `author` | `string` | 是 | 插件作者或组织 |
| `description` | `string` | 是 | 插件检测内容的简要描述 |
| `wasm_file` | `string` | 是 | 编译后的 WASM 模块文件名（相对于插件目录） |
| `platforms` | `string[]` | 是 | 目标平台：`"linux"`、`"macos"`、`"windows"` 或 `"all"` |
| `file_types` | `string[]` | 是 | 要检查的文件类型：`"pe"`、`"elf"`、`"macho"`、`"pdf"` 或 `"all"` |
| `min_engine_version` | `string` | 是 | 所需的最低 SD 引擎版本 |
| `permissions.network` | `boolean` | 否 | 插件是否可以访问网络（默认：`false`） |
| `permissions.filesystem` | `boolean` | 否 | 插件是否可以通过 WASI 访问宿主文件系统（默认：`false`） |
| `permissions.max_memory_mb` | `integer` | 否 | 最大线性内存（MiB）（默认：`64`） |
| `permissions.max_exec_ms` | `integer` | 否 | 最大执行时间（毫秒）（默认：`5000`） |

### 必需的 WASM 导出

你的 WASM 模块必须导出以下函数：

#### `scan(ptr: i32, len: i32) -> i32`

主扫描入口点。接收指向客户内存中文件数据的指针和长度。返回 0 到 100 的威胁分数：

- `0` = 安全
- `1-29` = 信息性
- `30-59` = 可疑
- `60-100` = 恶意

#### `memory`

模块必须将其线性内存导出为 `memory`，以便宿主可以写入文件数据和读取结果。

### 可选的 WASM 导出

| 导出 | 签名 | 说明 |
|------|------|------|
| `on_load() -> i32` | `() -> i32` | 编译后调用一次。返回 `0` 表示成功。 |
| `plugin_name(buf: i32, len: i32) -> i32` | `(i32, i32) -> i32` | 将插件名称写入缓冲区。返回实际长度。 |
| `plugin_version(buf: i32, len: i32) -> i32` | `(i32, i32) -> i32` | 将插件版本写入缓冲区。返回实际长度。 |
| `alloc(size: i32) -> i32` | `(i32) -> i32` | 分配 `size` 字节的客户内存。返回指针。 |

### 插件可用的宿主函数

宿主在 `"env"` 命名空间中提供以下函数：

#### `report_finding(name_ptr, name_len, score, detail_ptr, detail_len)`

报告威胁发现。在单次扫描中可多次调用。

- `name_ptr` / `name_len` -- 威胁名称字符串的指针和长度（例如 `"Trojan.Marker"`）
- `score` -- 威胁分数（0-100，会被截断）
- `detail_ptr` / `detail_len` -- 详情字符串的指针和长度

#### `log_message(level, msg_ptr, msg_len)`

将日志消息写入引擎的追踪系统。

- `level` -- `0`=trace、`1`=debug、`2`=info、`3`=warn、`4`=error
- `msg_ptr` / `msg_len` -- 消息字符串的指针和长度

#### `get_file_path(buf_ptr, buf_len) -> actual_len`

将正在扫描的文件路径读入客户缓冲区。

#### `get_file_type(buf_ptr, buf_len) -> actual_len`

将检测到的文件类型（例如 `"pe"`、`"elf"`、`"pdf"`）读入客户缓冲区。

### PluginFinding 结构体

当插件报告发现（通过 `report_finding()` 或返回非零分数）时，引擎会创建一个 `PluginFinding`：

```rust
pub struct PluginFinding {
    pub plugin_name: String,   // 插件名称
    pub threat_name: String,   // 例如 "Trojan.Marker"
    pub score: u32,            // 0-100
    pub detail: String,        // 自由格式的详情字符串
}
```

如果插件返回非零分数但没有调用 `report_finding()`，引擎会自动合成一个发现：

```
threat_name: "Plugin.<plugin_name>"
detail: "Plugin '<name>' returned threat score <score>"
```

### 开发流程

#### 1. 创建插件目录

```bash
mkdir -p ~/.sd/plugins/my-scanner
```

#### 2. 编写清单

```bash
cat > ~/.sd/plugins/my-scanner/plugin.json << 'EOF'
{
  "name": "My Custom Scanner",
  "version": "0.1.0",
  "author": "your-name",
  "description": "Detects custom threat patterns",
  "wasm_file": "my_scanner.wasm",
  "platforms": ["all"],
  "file_types": ["all"],
  "min_engine_version": "0.1.0",
  "permissions": {
    "network": false,
    "filesystem": false,
    "max_memory_mb": 64,
    "max_exec_ms": 5000
  }
}
EOF
```

#### 3. 编写插件（Rust 示例）

创建新的 Rust 库项目：

```bash
cargo new --lib my-scanner
cd my-scanner
```

在 `Cargo.toml` 中添加：

```toml
[lib]
crate-type = ["cdylib"]

[profile.release]
opt-level = "s"
lto = true
```

编写 `src/lib.rs`：

```rust
// 宿主函数导入
extern "C" {
    fn report_finding(
        name_ptr: *const u8, name_len: u32,
        score: u32,
        detail_ptr: *const u8, detail_len: u32,
    );
    fn log_message(level: u32, msg_ptr: *const u8, msg_len: u32);
}

#[no_mangle]
pub extern "C" fn on_load() -> i32 {
    let msg = b"My Custom Scanner loaded";
    unsafe { log_message(2, msg.as_ptr(), msg.len() as u32) };
    0 // success
}

#[no_mangle]
pub extern "C" fn scan(ptr: *const u8, len: u32) -> i32 {
    let data = unsafe { core::slice::from_raw_parts(ptr, len as usize) };

    // 示例：查找已知的恶意标记
    let marker = b"MALICIOUS_MARKER";
    if data.windows(marker.len()).any(|w| w == marker) {
        let name = b"Custom.MaliciousMarker";
        let detail = b"Found MALICIOUS_MARKER string in file data";
        unsafe {
            report_finding(
                name.as_ptr(), name.len() as u32,
                85,
                detail.as_ptr(), detail.len() as u32,
            );
        }
        return 85;
    }

    0 // clean
}
```

#### 4. 编译为 WASM

```bash
rustup target add wasm32-wasip1
cargo build --release --target wasm32-wasip1
cp target/wasm32-wasip1/release/my_scanner.wasm ~/.sd/plugins/my-scanner/
```

#### 5. 测试插件

```bash
# 创建包含标记的测试文件
echo "MALICIOUS_MARKER" > /tmp/test-marker.txt

# 使用调试日志扫描以查看插件活动
sd --log-level debug scan /tmp/test-marker.txt
```

::: tip
使用 `--log-level debug` 可查看详细的插件加载和执行信息，包括燃料消耗和内存使用情况。
:::

### 沙箱安全性

插件在 Wasmtime 沙箱中运行，受以下约束：

| 约束 | 执行方式 |
|------|----------|
| **内存限制** | 清单中的 `max_memory_mb`；Wasmtime 强制执行线性内存上限 |
| **CPU 限制** | `max_exec_ms` 转换为燃料单位；燃料耗尽时执行被终止 |
| **网络** | 默认禁用；需要 `permissions.network: true` |
| **文件系统** | 默认禁用；需要 `permissions.filesystem: true`（WASI 预开放） |
| **平台检查** | `platforms` 不匹配的插件在加载时跳过 |
| **文件类型过滤** | `file_types` 不匹配的插件在逐文件处理时跳过 |

::: warning
即使设置了 `network: true` 或 `filesystem: true`，WASI 沙箱也会将访问限制在特定目录和端点。这些权限是意图声明，而非无限制的访问授权。
:::

### 热重载

将新的插件目录放入 `~/.sd/plugins/`，注册表会在下次扫描时自动加载。对于守护进程，可通过调用 `sd update` 或重启守护进程来触发重载。

### 后续步骤

- 查看仓库中的[示例插件](https://github.com/sylvode/sd/tree/main/crates/plugins/examples/example-plugin)
- 了解[检测引擎](/zh/sd/detection/)流程，理解插件发现如何被聚合
- 查阅 [CLI 参考](/zh/sd/cli/)获取所有可用命令

---

## 桌面应用（GUI） {#gui}

SD 包含一个跨平台桌面应用，使用 **Tauri 2**（Rust 后端）和 **Vue 3**（TypeScript 前端）构建。GUI 为所有核心引擎功能提供了可视化界面，无需使用命令行。

### 架构

```
+----------------------------------------------+
|              SD Desktop App               |
|                                               |
|   Vue 3 Frontend          Tauri 2 Backend     |
|   (Vite + TypeScript)     (Rust + IPC)        |
|                                               |
|   +------------------+   +-----------------+  |
|   | Dashboard        |<->| scan_path()     |  |
|   | File Scanner     |   | scan_directory()|  |
|   | Quarantine Mgmt  |   | get_config()    |  |
|   | Config Editor    |   | save_config()   |  |
|   | Signature Update |   | update_sigs()   |  |
|   | Alert History    |   | get_alerts()    |  |
|   | Adblock Panel    |   | adblock_*()     |  |
|   | Monitor Control  |   | start/stop()    |  |
|   +------------------+   +-----------------+  |
|                                               |
|   System Tray Icon (32x32)                    |
+----------------------------------------------+
```

Tauri 后端暴露 18 个 IPC 命令，Vue 前端通过这些命令与扫描引擎、隔离区、签名数据库和广告拦截过滤引擎交互。所有繁重计算（扫描、YARA 匹配、哈希查找）在 Rust 中运行；前端仅负责渲染。

### 功能特性

#### 实时仪表盘

仪表盘提供安全状态的概览：

- **总扫描次数**
- **发现威胁数**
- **已隔离文件数**
- **上次扫描时间**
- **监控状态**（活跃/未活跃）
- **扫描历史图表**（最近 7 天）
- **最近威胁列表**（含路径、威胁名称和严重级别）

<!-- Screenshot placeholder: dashboard.png -->

#### 拖放扫描

将文件或文件夹拖放到应用窗口即可立即开始扫描。结果显示在可排序的表格中，包含路径、威胁级别、检测类型、威胁名称和扫描时间等列。

<!-- Screenshot placeholder: scan-results.png -->

#### 隔离区管理

通过可视化界面查看、恢复和删除已隔离的文件：

- 可排序表格，包含 ID、原始路径、威胁名称、日期和文件大小
- 一键恢复到原始位置
- 一键永久删除
- 隔离区统计（文件总数、总大小、最早/最新条目）

#### 配置编辑器

通过表单界面编辑所有引擎设置。更改会写入 `~/.sd/config.json`，在下次扫描时生效。

#### 签名更新

在 GUI 中触发签名数据库更新。后端下载最新清单，验证 SHA-256 完整性并安装更新。引擎会自动使用新签名重新初始化。

#### 广告拦截面板

管理广告和恶意域名拦截：

- 启用/禁用广告拦截
- 同步过滤列表
- 检查单个域名
- 查看拦截日志（最近 50 条）
- 查看列表配置和统计信息

#### 系统托盘

SD 常驻系统托盘，提供快速访问：

- 打开主窗口
- 启动/停止实时监控
- 检查守护进程状态
- 触发快速扫描
- 退出应用

::: tip
系统托盘图标配置为 32x32 像素。在高 DPI 显示器上，Tauri 会自动使用 `128x128@2x.png` 变体。
:::

### 从源码构建

#### 前置条件

- **Rust** 1.85.0 或更高版本
- **Node.js** 18+ 及 npm
- **系统依赖**（Linux）：

```bash
# Debian/Ubuntu
sudo apt install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf

# Fedora
sudo dnf install -y webkit2gtk4.1-devel libappindicator-gtk3-devel librsvg2-devel
```

#### 开发模式

同时运行前端开发服务器和 Tauri 后端，支持热重载：

```bash
cd gui
npm install
npm run tauri dev
```

这将启动：
- Vite 开发服务器，地址为 `http://localhost:1420`
- Tauri 后端，加载开发 URL

#### 生产构建

构建可分发的应用包：

```bash
cd gui
npm install
npm run tauri build
```

构建输出因平台而异：

| 平台 | 输出 |
|------|------|
| Linux | `.deb`、`.AppImage`、`.rpm`，位于 `src-tauri/target/release/bundle/` |
| macOS | `.dmg`、`.app`，位于 `src-tauri/target/release/bundle/` |
| Windows | `.msi`、`.exe`，位于 `src-tauri\target\release\bundle\` |

### 应用配置

Tauri 应用通过 `gui/src-tauri/tauri.conf.json` 配置：

```json
{
  "productName": "SD",
  "version": "0.1.0",
  "identifier": "com.prxsd.app",
  "app": {
    "windows": [
      {
        "title": "SD Antivirus",
        "width": 1200,
        "height": 800,
        "minWidth": 900,
        "minHeight": 600,
        "center": true,
        "resizable": true
      }
    ],
    "trayIcon": {
      "id": "main-tray",
      "iconPath": "icons/32x32.png",
      "tooltip": "SD Antivirus"
    }
  }
}
```

### IPC 命令

后端向前端暴露以下 Tauri 命令：

| 命令 | 说明 |
|------|------|
| `scan_path` | 扫描文件或目录，返回结果 |
| `scan_directory` | 递归扫描目录 |
| `start_monitor` | 验证并启动实时监控 |
| `stop_monitor` | 停止监控守护进程 |
| `get_quarantine_list` | 列出所有隔离条目 |
| `restore_quarantine` | 按 ID 恢复隔离文件 |
| `delete_quarantine` | 按 ID 删除隔离条目 |
| `get_config` | 读取当前扫描配置 |
| `save_config` | 将扫描配置写入磁盘 |
| `get_engine_info` | 获取引擎版本、签名数量、YARA 规则 |
| `update_signatures` | 下载并安装最新签名 |
| `get_alert_history` | 从审计日志读取告警历史 |
| `get_dashboard_stats` | 聚合仪表盘统计数据 |
| `get_adblock_stats` | 获取广告拦截状态和规则数量 |
| `adblock_enable` | 启用 hosts 文件广告拦截 |
| `adblock_disable` | 禁用 hosts 文件广告拦截 |
| `adblock_sync` | 重新下载过滤列表 |
| `adblock_check` | 检查域名是否被拦截 |
| `get_adblock_log` | 读取最近的拦截日志条目 |

### 数据目录

GUI 使用与 CLI 相同的 `~/.sd/` 数据目录。在 GUI 中所做的配置更改对 `sd` 命令可见，反之亦然。

::: warning
GUI 和 CLI 共享相同的扫描引擎状态。如果守护进程通过 `sd daemon` 运行，GUI 的"启动监控"按钮会验证就绪状态，但实际监控由守护进程处理。避免同时在相同文件上运行 GUI 扫描器和守护进程扫描器。
:::

### 技术栈

| 组件 | 技术 |
|------|------|
| 后端 | Tauri 2, Rust |
| 前端 | Vue 3, TypeScript, Vite 6 |
| IPC | Tauri 命令协议 |
| 托盘 | Tauri 托盘插件 |
| 打包器 | Tauri 打包器（deb/AppImage/dmg/msi） |
| API 绑定 | `@tauri-apps/api` v2 |

### 后续步骤

- 按照[安装指南](/zh/sd/getting-started/installation)安装 SD
- 了解 [CLI](/zh/sd/cli/) 以实现脚本化和自动化
- 通过[配置参考](/zh/sd/configuration/#reference)配置引擎
- 使用 [WASM 插件](#plugins)扩展检测能力
