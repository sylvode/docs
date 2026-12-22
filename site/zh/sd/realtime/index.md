---
title: 实时防护
---

# 实时防护

---

## 文件监控 {#monitor}

`sd monitor` 命令监视目录中的文件系统活动，并实时扫描新建或修改的文件。这是在恶意软件落盘后、执行前将其捕获的最主要方式。

### 用法

```bash
sd monitor [OPTIONS] [PATHS...]
```

如果未指定路径，`sd monitor` 将监视当前工作目录。

### 选项

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--recursive` | `-r` | `true` | 递归监视子目录 |
| `--block` | `-b` | `false` | 在扫描完成前阻止文件执行（仅限 Linux） |
| `--daemon` | `-d` | `false` | 以守护进程方式在后台运行 |
| `--pid-file` | | | 将 PID 写入指定文件（隐含 `--daemon`） |
| `--exclude` | `-e` | | 排除的 glob 模式（可重复指定） |
| `--log-file` | | | 将日志输出写入文件而非 stderr |
| `--auto-quarantine` | `-q` | `false` | 自动隔离检测到的威胁 |
| `--events` | | all | 监听的事件类型，逗号分隔 |
| `--json` | | `false` | 以 JSON Lines 格式输出事件 |

### 平台机制

SD 在每个平台上使用最强大的文件系统 API：

| 平台 | API | 能力 |
|------|-----|------|
| **Linux** | fanotify（内核 5.1+） | 全系统监控、执行权限控制、文件描述符透传 |
| **Linux（回退）** | inotify | 逐目录监视，不支持阻止模式 |
| **macOS** | FSEvents | 低延迟递归监控、历史事件回放 |
| **Windows** | ReadDirectoryChangesW | 基于完成端口的逐目录异步监控 |

::: tip
在 Linux 上，`sd monitor` 需要 `CAP_SYS_ADMIN` 能力（或 root 权限）才能使用 fanotify。如果不可用，会自动回退到 inotify 并输出警告。
:::

### 监控事件

以下文件系统事件会触发扫描：

| 事件 | 说明 | 支持平台 |
|------|------|----------|
| `Create` | 新建文件 | 全平台 |
| `Modify` | 文件内容被写入 | 全平台 |
| `CloseWrite` | 文件写入后关闭（避免扫描不完整的文件） | Linux |
| `Delete` | 文件被删除 | 全平台 |
| `Rename` | 文件被重命名或移动 | 全平台 |
| `Open` | 文件被打开读取 | Linux (fanotify) |
| `Execute` | 文件即将被执行 | Linux (fanotify) |

使用 `--events` 过滤触发扫描的事件：

```bash
# 仅在新建文件和写入完成时扫描
sd monitor --events Create,CloseWrite /home
```

### 阻止模式

在支持 fanotify 的 Linux 系统上，`--block` 启用 `FAN_OPEN_EXEC_PERM` 模式。在此模式下，内核会暂停进程执行，直到 SD 返回判定结果：

```bash
sudo sd monitor --block /usr/local/bin /tmp
```

::: warning
阻止模式会为监控路径下的每次程序启动增加延迟。建议仅对高风险目录（如 `/tmp` 或下载文件夹）使用，不要对 `/usr` 或 `/lib` 等系统级路径使用。
:::

当阻止模式下检测到威胁时：

1. 文件的打开/执行请求被内核**拒绝**
2. 事件以 `BLOCKED` 判定结果记录到日志
3. 如果设置了 `--auto-quarantine`，文件将被移入隔离区

### 守护进程模式

使用 `--daemon` 将监控进程从终端分离：

```bash
sd monitor --daemon --pid-file /var/run/sd-monitor.pid /home /tmp /var/www
```

发送 `SIGTERM` 停止守护进程：

```bash
kill $(cat /var/run/sd-monitor.pid)
```

如果通过守护进程管理器运行，也可以使用 `sd daemon stop`。详见[守护进程](#daemon)。

### 示例

```bash
# 监视 home 和 tmp 目录
sd monitor /home /tmp

# 监视并自动隔离威胁
sd monitor --auto-quarantine /home/downloads

# Linux 下对敏感目录启用阻止模式
sudo sd monitor --block --auto-quarantine /tmp

# 排除构建产物和 node_modules
sd monitor -e "*.o" -e "node_modules/**" /home/dev/projects

# 以守护进程方式运行，JSON 格式日志
sd monitor --daemon --json --log-file /var/log/sd-monitor.json /home

# 仅监控特定事件
sd monitor --events Create,Modify,Rename /var/www
```

### JSON 输出

启用 `--json` 后，每个事件输出一行 JSON：

```json
{
  "timestamp": "2026-03-21T10:15:32.456Z",
  "event": "CloseWrite",
  "path": "/tmp/payload.exe",
  "verdict": "malicious",
  "threat": "Win.Trojan.Agent-123456",
  "action": "quarantined",
  "scan_ms": 12
}
```

### 后续步骤

- [守护进程](#daemon) -- 以托管后台服务方式运行监控
- [勒索软件防护](#ransomware) -- 专项勒索软件行为检测
- [隔离区管理](/zh/sd/quarantine/) -- 管理已隔离的文件
- [威胁响应](/zh/sd/quarantine/#remediation) -- 配置自动响应策略

---

## 守护进程 {#daemon}

`sd daemon` 命令将 SD 作为长期运行的后台进程启动，同时提供实时文件监控和自动签名更新功能。对于需要持续防护的服务器和工作站，这是推荐的运行方式。

### 用法

```bash
sd daemon [SUBCOMMAND] [OPTIONS]
```

#### 子命令

| 子命令 | 说明 |
|--------|------|
| `start` | 启动守护进程（未指定子命令时的默认行为） |
| `stop` | 停止运行中的守护进程 |
| `restart` | 先停止再重新启动守护进程 |
| `status` | 显示守护进程状态和统计信息 |

### 选项（start）

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--watch` | `-w` | `/home,/tmp` | 逗号分隔的监控路径 |
| `--update-hours` | `-u` | `6` | 自动签名更新间隔（小时） |
| `--no-update` | | `false` | 禁用自动签名更新 |
| `--block` | `-b` | `false` | 启用阻止模式（Linux fanotify） |
| `--auto-quarantine` | `-q` | `false` | 自动隔离检测到的威胁 |
| `--pid-file` | | `~/.sd/sd.pid` | PID 文件位置 |
| `--log-file` | | `~/.sd/daemon.log` | 日志文件位置 |
| `--log-level` | `-l` | `info` | 日志详细级别：`trace`、`debug`、`info`、`warn`、`error` |
| `--config` | `-c` | `~/.sd/config.toml` | 配置文件路径 |

### 守护进程管理的子系统

启动后，`sd daemon` 会运行两个子系统：

1. **文件监控器** -- 监视配置的路径中的文件系统事件，并扫描新建或修改的文件。等效于使用相同路径运行 `sd monitor`。
2. **更新调度器** -- 定期检查并下载新的威胁签名（哈希数据库、YARA 规则、IOC 数据源）。等效于按配置的间隔运行 `sd update`。

### 默认监控路径

未指定 `--watch` 时，守护进程监控以下路径：

| 平台 | 默认路径 |
|------|----------|
| Linux | `/home`、`/tmp` |
| macOS | `/Users`、`/tmp`、`/private/tmp` |
| Windows | `C:\Users`、`C:\Windows\Temp` |

可通过配置文件或 `--watch` 覆盖默认值：

```bash
sd daemon start --watch /home,/tmp,/var/www,/opt
```

### 查看状态

使用 `sd daemon status`（或简写 `sd status`）查看守护进程状态：

```bash
sd status
```

```
SD Daemon Status
  State:          running (PID 48231)
  Uptime:         3 days, 14 hours, 22 minutes
  Watched paths:  /home, /tmp
  Files scanned:  12,847
  Threats found:  3 (2 quarantined, 1 reported)
  Last update:    2026-03-21 08:00:12 UTC (signatures v2026.0321.1)
  Next update:    2026-03-21 14:00:12 UTC
  Memory usage:   42 MB
```

### systemd 集成（Linux）

创建 systemd 服务实现开机自启：

```ini
[Unit]
Description=SD Antivirus Daemon
After=network-online.target
Wants=network-online.target

[Service]
Type=forking
ExecStart=/usr/local/bin/sd daemon start
ExecStop=/usr/local/bin/sd daemon stop
ExecReload=/bin/kill -HUP $MAINPID
PIDFile=/var/lib/sd/sd.pid
Restart=on-failure
RestartSec=10
User=root

# 安全加固
NoNewPrivileges=yes
ProtectSystem=strict
ReadWritePaths=/var/lib/sd /home /tmp

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now sd
sudo systemctl status sd
sudo journalctl -u sd -f
```

::: tip
守护进程需要 root 权限才能使用 fanotify 阻止模式。对于非阻止监控，可以使用有监控路径读取权限的普通用户运行。
:::

### launchd 集成（macOS）

在 `/Library/LaunchDaemons/com.sylvode.sd.plist` 创建启动守护进程配置：

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.sylvode.sd</string>
    <key>ProgramArguments</key>
    <array>
        <string>/usr/local/bin/sd</string>
        <string>daemon</string>
        <string>start</string>
        <string>--watch</string>
        <string>/Users,/tmp</string>
    </array>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>StandardOutPath</key>
    <string>/var/log/sd.log</string>
    <key>StandardErrorPath</key>
    <string>/var/log/sd.log</string>
</dict>
</plist>
```

```bash
sudo launchctl load /Library/LaunchDaemons/com.sylvode.sd.plist
sudo launchctl list | grep sylvode
```

### 信号处理

| 信号 | 行为 |
|------|------|
| `SIGHUP` | 重新加载配置并重启监控，无需完全重启 |
| `SIGTERM` | 优雅关闭 -- 完成当前扫描，刷新日志 |
| `SIGINT` | 同 `SIGTERM` |
| `SIGUSR1` | 立即触发签名更新 |

```bash
# 强制立即更新
kill -USR1 $(cat ~/.sd/sd.pid)
```

### 示例

```bash
# 使用默认配置启动守护进程
sd daemon start

# 自定义监控路径和 4 小时更新周期
sd daemon start --watch /home,/tmp,/var/www --update-hours 4

# 启用阻止模式和自动隔离
sudo sd daemon start --block --auto-quarantine

# 查看守护进程状态
sd status

# 重启守护进程
sd daemon restart

# 停止守护进程
sd daemon stop
```

::: warning
停止守护进程将禁用所有实时防护。守护进程停止期间发生的文件系统事件不会被追溯扫描。
:::

### 后续步骤

- [文件监控](#monitor) -- 详细的监控配置
- [勒索软件防护](#ransomware) -- 行为级勒索软件检测
- [更新签名](/zh/sd/signatures/#update) -- 手动更新签名
- [Webhook 告警](/zh/sd/alerts/#webhook) -- 检测到威胁时获取通知

---

## 勒索软件防护 {#ransomware}

SD 内置了专门的 `RansomwareDetector` 引擎，可实时识别勒索软件行为。与依赖已知样本的签名检测不同，勒索软件检测器采用行为启发式分析，能够在零日勒索软件完成加密之前将其拦截。

### 工作原理

勒索软件检测器作为实时监控的一部分运行，通过分析文件系统事件来识别活跃加密行为的模式。检测基于三个维度进行：

#### 1. 批量加密检测

检测器跟踪每个进程和每个目录的文件修改频率。当单个进程在短时间窗口内修改了异常大量的文件时，会触发告警。

| 参数 | 默认值 | 说明 |
|------|--------|------|
| `batch_threshold` | `20` | 触发检测的文件修改次数阈值 |
| `batch_window_secs` | `10` | 批量计数的时间窗口（秒） |
| `min_files_affected` | `5` | 触发告警的最少受影响文件数 |

```toml
[ransomware]
enabled = true
batch_threshold = 20
batch_window_secs = 10
min_files_affected = 5
```

#### 2. 扩展名变更监控

勒索软件通常在加密后将文件重命名为新的扩展名。检测器监视大规模扩展名变更，特别是已知的勒索软件扩展名：

```
.encrypted, .enc, .locked, .crypto, .crypt, .crypted,
.ransomware, .ransom, .rans, .pay, .pay2key,
.locky, .zepto, .cerber, .cerber3, .dharma, .wallet,
.onion, .wncry, .wcry, .wannacry, .petya, .notpetya,
.ryuk, .conti, .lockbit, .revil, .sodinokibi,
.maze, .egregor, .darkside, .blackmatter, .hive,
.deadbolt, .akira, .alphv, .blackcat, .royal,
.rhysida, .medusa, .bianlian, .clop, .8base
```

::: warning
仅靠扩展名监控是不够的 -- 高级勒索软件可能使用随机或看似合法的扩展名。SD 将扩展名变更与熵值分析相结合，以实现可靠检测。
:::

#### 3. 高熵值检测

加密文件具有接近最大值的 Shannon 熵（字节级分析接近 8.0）。检测器比较文件修改前后的熵值变化：

| 指标 | 阈值 | 含义 |
|------|------|------|
| 文件熵值 | > 7.8 | 文件内容很可能是加密或压缩数据 |
| 熵值变化量 | > 3.0 | 文件从低熵变为高熵（加密行为） |
| 文件头熵值 | > 7.5 | 前 4KB 为高熵（原始魔数字节被破坏） |

当一个文件在修改后熵值显著跳升，且该文件之前是已知文档类型（PDF、DOCX、图片），这是加密行为的强力指标。

### 检测评分

每个检测维度为勒索软件综合评分贡献分数：

| 信号 | 权重 | 说明 |
|------|------|------|
| 批量文件修改 | 40 | 单个进程快速修改大量文件 |
| 扩展名变更为已知勒索软件扩展名 | 30 | 文件被重命名为勒索软件扩展名 |
| 扩展名变更为未知扩展名 | 15 | 文件被重命名为异常的新扩展名 |
| 高熵值变化量 | 25 | 文件熵值急剧上升 |
| 高绝对熵值 | 10 | 文件熵值接近最大值 |
| 勒索信创建 | 35 | 检测到匹配勒索信模式的文件 |
| 卷影副本删除 | 50 | 尝试删除卷影副本 |

综合评分超过 **60** 触发 `MALICIOUS`（恶意）判定，**30-59** 之间产生 `SUSPICIOUS`（可疑）告警。

### 勒索信检测

检测器监视匹配常见勒索信模式的文件创建行为：

```
README_RESTORE_FILES.txt, HOW_TO_DECRYPT.txt,
DECRYPT_INSTRUCTIONS.html, YOUR_FILES_ARE_ENCRYPTED.txt,
RECOVER_YOUR_FILES.txt, !README!.txt, _readme.txt,
HELP_DECRYPT.html, RANSOM_NOTE.txt, #DECRYPT#.txt
```

::: tip
勒索信检测基于文件名模式匹配，不要求勒索信文件本身是恶意的。只要创建了匹配这些模式的文件，结合其他信号，即可为勒索软件评分贡献分数。
:::

### 自动响应

检测到勒索软件时，响应取决于配置的策略：

| 动作 | 说明 |
|------|------|
| **Alert** | 记录事件并发送通知（webhook、邮件） |
| **Block** | 拒绝文件操作（仅限 Linux fanotify 阻止模式） |
| **Kill** | 终止违规进程 |
| **Quarantine** | 将受影响文件移入加密隔离区 |
| **Isolate** | 阻断该机器的所有网络访问（紧急措施） |

在 `config.toml` 中配置响应策略：

```toml
[ransomware.response]
on_detection = "kill"           # alert | block | kill | quarantine | isolate
quarantine_affected = true      # 将被修改的文件作为证据隔离
notify_webhook = true           # 发送 webhook 通知
notify_email = true             # 发送邮件告警
snapshot_process_tree = true    # 捕获进程树用于取证
```

### 配置

完整的勒索软件检测器配置：

```toml
[ransomware]
enabled = true
batch_threshold = 20
batch_window_secs = 10
min_files_affected = 5
entropy_threshold = 7.8
entropy_delta_threshold = 3.0
score_threshold_malicious = 60
score_threshold_suspicious = 30

# 以更高灵敏度保护的目录
protected_dirs = [
    "~/Documents",
    "~/Pictures",
    "~/Desktop",
    "/var/www",
]

# 免于监控的进程（如备份软件）
exempt_processes = [
    "borgbackup",
    "restic",
    "rsync",
]

[ransomware.response]
on_detection = "kill"
quarantine_affected = true
notify_webhook = true
notify_email = false
```

### 示例

```bash
# 启动带勒索软件防护的监控
sd monitor --auto-quarantine /home

# 守护进程模式下勒索软件检测器默认启用
sd daemon start

# 查看勒索软件检测器状态
sd status --verbose
```

### 后续步骤

- [文件监控](#monitor) -- 配置实时监控
- [守护进程](#daemon) -- 作为后台服务运行
- [威胁响应](/zh/sd/quarantine/#remediation) -- 完整的修复策略配置
- [Webhook 告警](/zh/sd/alerts/#webhook) -- 获取即时通知
