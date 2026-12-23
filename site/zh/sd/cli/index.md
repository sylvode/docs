---
title: CLI 命令参考
description: sd v0.3.0 全部 CLI 子命令的完整参考，涵盖文件扫描、AI 模型静态检查、默认防护信任索引、实时监控、eBPF 运行时、隔离区迁移与终端界面。
---
# CLI 命令参考

`sd` 命令行界面（`v0.3.0`）提供文件与系统扫描、AI 模型静态检查、实时监控、默认系统防护信任管理、隔离区操作以及交互式终端界面（`sd tui`）。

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
| `sd model scan <PATH>` | 静态检查 AI 模型文件或仓库（GGUF、SafeTensors、ONNX、PyTorch、Keras/TF），不执行任何模型代码；加 `--json` 输出 `sd.model-report/1` |
| `sd scan-memory` | 扫描运行中的进程内存（仅 Linux，需要 root） |
| `sd scan-usb [DEVICE]` | 扫描 USB/可移动设备 |
| `sd check-rootkit` | 检查 rootkit 指标（仅 Linux） |

### 常用 `sd scan` 选项

| 选项 | 说明 |
|------|------|
| `-r, --recursive` / `--no-recursive` | 控制目录递归扫描（目录默认递归；`--no-recursive` 仅扫描顶层文件） |
| `--json` / `--json-object` | 输出 JSON 结果（`--json-object` 输出单个 JSON 对象，包含结果与跳过文件数统计摘要） |
| `--strict-exit` | 发现威胁退出 `1`、扫描不完整退出 `3`、命令出错退出 `2`（默认除命令失败外均退出 `0`） |
| `--no-default-exclusions` | 本次扫描不排除 SD 自身数据目录（规则文件、审计日志、更新暂存区、Apple 规则库） |
| `--auto-quarantine` / `--remediate` | 自动隔离检测到的威胁，或执行自动处置（终止进程、隔离文件、报告持久化项） |
| `-t, --threads <N>` / `-e, --exclude <GLOB>` / `--report <PATH>` | 扫描线程数、排除通配符与 HTML 报告路径 |

```bash
# 递归扫描目录并自动隔离
sd scan /home --auto-quarantine

# 仅扫描顶层文件（不递归子目录）
sd scan /downloads --no-recursive

# CI 友好单 JSON 对象输出并启用严格退出码（1=威胁，3=不完整，2=错误）
sd scan /srv/app --json-object --strict-exit

# 扫描时包含 SD 自身数据目录
sd scan /etc/prx-sd --no-default-exclusions

# 使用 4 线程扫描并生成 HTML 报告
sd scan /var --threads 4 --report /tmp/report.html

# 静态检查 AI 模型文件或仓库（输出 sd.model-report/1）
sd model scan ./model.gguf --profile standard --json
sd model scan ./hf-model-repo --profile deep --verify-content --json

# 扫描进程内存（Linux，需要 root）
sudo sd scan-memory --pid 1234

# 扫描 USB 设备
sd scan-usb /dev/sdb1 --auto-quarantine

# 检查 rootkit（Linux，需要 root）
sudo sd check-rootkit --json
```

## 实时监控与 eBPF 运行时

持续文件系统监控、后台守护进程运行以及 eBPF 运行时状态诊断命令。

| 命令 | 说明 |
|------|------|
| `sd monitor <PATHS...> [--backend auto\|notify\|ebpf\|fanotify] [--ebpf-policy <FILE>] [--block] [--daemon]` | 启动实时文件系统监控并可选择监控后端 |
| `sd daemon [PATHS...] [--update-hours N] [--ebpf] [--ebpf-fail-open] [--ebpf-policy <FILE>]` | 作为后台守护进程运行，包含监控与自动签名更新 |
| `sd runtime status` | 显示 eBPF 运行时状态、内核能力与事件指标 |

```bash
# 自动选择最佳监控后端（fanotify -> ebpf -> notify）
sd monitor /home /tmp --backend auto

# 显式指定 notify 或 fanotify 后端
sd monitor /home --backend notify
sudo sd monitor /home --backend fanotify --block

# 使用 eBPF 后端与运行时响应策略（Linux，需通过 --features ebpf 构建）
sudo sd monitor /home /tmp --backend ebpf --ebpf-policy /etc/prx-sd/ebpf-policy.toml

# 查看 eBPF 运行时能力与统计
sd runtime status

# 以守护进程运行并启用 eBPF 策略
sudo sd daemon /home /tmp --update-hours 4 --ebpf --ebpf-policy /etc/prx-sd/ebpf-policy.toml
```

## 默认系统防护（`trust`、`recover`、`agent`、`shell-hook`）

面向 Linux 默认系统防护（`/etc/prx-sd`）的信任索引管理、文件恢复、桌面通知和下载即执行（`curl ... | sh`）Shell 预警命令。

| 命令 | 说明 |
|------|------|
| `sd trust baseline [--json]` | 执行一次性基线建立：索引已安装软件包并学习应用目录中的可信程序 |
| `sd trust explain <PATH> [--json]` | 查看程序的信任类别、判定原因、来源及对象集合 |
| `sd trust list [--class <CLASS>] [--limit N] [--json]` | 列出信任索引中的条目 |
| `sd trust allow [<PATH> \| --package <PKG>] [--reason <TEXT>] [--fingerprint <HEX>] [--user <UID> \| --all-users] [--send]` | 为已核验程序或已安装软件包授予信任（需要 root） |
| `sd trust revoke <PATH>` | 撤销指定程序的信任授权及记忆记录 |
| `sd recover --list` / `sd recover --tree <ID> [--dry-run] [--json]` | 列出或恢复受默认防护约束的进程树修改、删除或创建的文件（Linux，需要 root） |
| `sd agent [--list]` | 以桌面通知方式展示默认防护提醒（加 `--list` 打印最近提醒并退出） |
| `sd shell-hook bash\|zsh` | 输出 bash/zsh 钩子片段，在直接执行网络下载脚本前发出预警 |
| `sd shell-hook check -- <CMD...>` | 检查单条命令行并在运行下载代码时输出警告（永不阻断，始终退出 `0`） |

```bash
# 建立基线并检查程序信任状态
sudo sd trust baseline --json
sd trust explain /usr/bin/curl --json
sd trust list --class package-verified

# 授予或撤销信任
sudo sd trust allow /opt/mytool/bin/mytool --reason "verified internal build"
sudo sd trust revoke /opt/mytool/bin/mytool

# 查看并演练进程树文件恢复
sudo sd recover --list
sudo sd recover --tree 42 --dry-run

# 查看最近的桌面防护提醒
sd agent --list

# 在 bash 或 zsh 中启用 shell-hook 预警
eval "$(sd shell-hook bash)"
eval "$(sd shell-hook zsh)"
```

## 隔离区管理

管理加密隔离区（采用 HKDF-SHA256 派生密钥与 1 MiB 认证分段的 AES-128-GCM 保险库格式；兼容读取旧版 AES-256-GCM 条目并支持平滑迁移）。

| 命令 | 说明 |
|------|------|
| `sd quarantine list` | 列出所有已隔离的文件 |
| `sd quarantine restore <ID> [--to <PATH>] [--overwrite] [--yes]` | 将已隔离的文件恢复到原始或指定路径 |
| `sd quarantine delete <ID>` | 永久删除已隔离的文件 |
| `sd quarantine delete-all [--yes]` | 永久删除所有已隔离的文件 |
| `sd quarantine stats` | 显示隔离区统计信息 |
| `sd quarantine migrate` | 将旧版本写入的隔离条目重新封装为当前分段 AES-128-GCM 格式（中断可续传） |

```bash
# 列出已隔离的文件
sd quarantine list

# 恢复文件（使用 ID 的前 8 个字符）
sd quarantine restore a1b2c3d4

# 恢复到其他路径
sd quarantine restore a1b2c3d4 --to /tmp/recovered/

# 将旧版 AES-256-GCM 条目迁移至当前分段 AES-128-GCM 保险库格式
sd quarantine migrate

# 删除特定条目或查看统计
sd quarantine delete a1b2c3d4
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

## 终端交互界面（`sd tui`） {#gui}

SD `v0.3.0` 内置了直接编译进 `sd` 二进制文件的交互式终端用户界面（`sd tui`），不再提供单独的桌面 GUI 编译选项。

### 启动选项

| 选项 | 说明 |
|------|------|
| `[PATHS...]` | 在扫描视图中预填充目标路径 |
| `--screen <SCREEN>` | 启动后直接打开指定视图 |
| `--ascii` | 仅使用 ASCII 边框与符号 |
| `--no-color` | 禁用彩色输出（等效于设置 `NO_COLOR`） |
| `--read-only` | 禁用所有状态变更操作 |
| `--theme <THEME>` | 配色主题：`sublime`（默认）、`light`、`plain` |
| `--lang <LANG>` | 界面语言，例如 `en` 或 `zh-CN` |

```bash
# 启动交互式终端界面
sd tui

# 以只读模式打开并预填充扫描路径
sd tui /home /tmp --read-only

# 使用无色彩纯 ASCII 模式（适合精简终端或 SSH）
sd tui --ascii --no-color --theme plain
```

TUI 与 CLI 共享同一数据目录（普通用户为 `~/.prx-sd/`，root 为 `/etc/prx-sd`），并实时显示运行中的守护进程是处于拦截模式还是仅检测模式。

### 后续步骤

- 按照[安装指南](/zh/sd/getting-started/installation)安装 SD
- 通过[配置参考](/zh/sd/configuration/#reference)配置引擎
- 使用 [WASM 插件](#plugins)扩展检测能力
