---
title: 告警与定时扫描
---

# 告警与定时扫描

---

## Webhook 告警 {#webhook}

SD 可以在检测到威胁、文件被隔离或扫描完成时向 webhook 端点发送实时通知。Webhook 支持与 Slack、Discord、Microsoft Teams、PagerDuty 或任何自定义 HTTP 端点集成。

### 用法

```bash
sd webhook <SUBCOMMAND> [OPTIONS]
```

#### 子命令

| 子命令 | 说明 |
|--------|------|
| `add` | 注册新的 webhook 端点 |
| `remove` | 移除已注册的 webhook |
| `list` | 列出所有已注册的 webhook |
| `test` | 向 webhook 发送测试通知 |

### 添加 Webhook

```bash
sd webhook add [OPTIONS] <URL>
```

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--format` | `-f` | `generic` | 载荷格式：`slack`、`discord`、`teams`、`generic` |
| `--name` | `-n` | 自动 | 该 webhook 的可读名称 |
| `--events` | `-e` | all | 触发通知的事件，逗号分隔 |
| `--secret` | `-s` | | 用于载荷验证的 HMAC-SHA256 签名密钥 |
| `--min-severity` | | `suspicious` | 触发通知的最低严重级别：`suspicious`、`malicious` |

#### 支持的事件

| 事件 | 说明 |
|------|------|
| `threat_detected` | 发现恶意或可疑文件 |
| `file_quarantined` | 文件已被移入隔离区 |
| `scan_completed` | 扫描任务完成 |
| `update_completed` | 签名更新完成 |
| `ransomware_alert` | 检测到勒索软件行为 |
| `daemon_status` | 守护进程启动、停止或遇到错误 |

#### 示例

```bash
# 添加 Slack webhook
sd webhook add --format slack --name "security-alerts" \
  "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"

# 添加 Discord webhook
sd webhook add --format discord --name "av-alerts" \
  "https://discord.com/api/webhooks/1234567890/abcdefg"

# 添加带 HMAC 签名的通用 webhook
sd webhook add --format generic --secret "my-signing-secret" \
  --name "siem-ingest" "https://siem.example.com/api/v1/alerts"

# 添加仅针对恶意告警的 webhook
sd webhook add --format slack --min-severity malicious \
  --events threat_detected,ransomware_alert \
  "https://hooks.slack.com/services/T00000/B00000/CRITICAL"
```

### 列出 Webhook

```bash
sd webhook list
```

```
Registered Webhooks (3)

Name              Format    Events              Min Severity  URL
security-alerts   slack     all                 suspicious    https://hooks.slack.com/...XXXX
av-alerts         discord   all                 suspicious    https://discord.com/...defg
siem-ingest       generic   all                 suspicious    https://siem.example.com/...
```

### 移除 Webhook

```bash
# 按名称移除
sd webhook remove security-alerts

# 按 URL 移除
sd webhook remove "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"
```

### 测试 Webhook

发送测试通知以验证连接性：

```bash
# 测试指定 webhook
sd webhook test security-alerts

# 测试所有 webhook
sd webhook test --all
```

测试会发送一个示例威胁检测载荷，便于你验证格式和投递是否正常。

### 载荷格式

#### 通用格式

默认的 `generic` 格式通过 HTTP POST 发送 JSON 载荷：

```json
{
  "event": "threat_detected",
  "timestamp": "2026-03-21T10:15:32Z",
  "hostname": "web-server-01",
  "threat": {
    "file": "/tmp/payload.exe",
    "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
    "size": 245760,
    "severity": "malicious",
    "detection": {
      "engine": "yara",
      "rule": "Win_Trojan_AgentTesla",
      "source": "neo23x0/signature-base"
    }
  },
  "action_taken": "quarantined",
  "quarantine_id": "a1b2c3d4"
}
```

通用载荷包含的 HTTP 头：

```
Content-Type: application/json
User-Agent: SD/1.0
X-SD-Event: threat_detected
X-SD-Signature: sha256=<HMAC signature>  (如配置了密钥)
```

#### Slack 格式

Slack webhook 接收带有按严重级别着色的格式化消息：

```json
{
  "attachments": [{
    "color": "#ff0000",
    "title": "Threat Detected: Win_Trojan_AgentTesla",
    "fields": [
      {"title": "File", "value": "/tmp/payload.exe", "short": false},
      {"title": "Severity", "value": "MALICIOUS", "short": true},
      {"title": "Action", "value": "Quarantined", "short": true},
      {"title": "Host", "value": "web-server-01", "short": true},
      {"title": "SHA-256", "value": "`e3b0c44298fc...`", "short": false}
    ],
    "ts": 1742554532
  }]
}
```

#### Discord 格式

Discord webhook 使用 embeds 格式：

```json
{
  "embeds": [{
    "title": "Threat Detected",
    "description": "**Win_Trojan_AgentTesla** found in `/tmp/payload.exe`",
    "color": 16711680,
    "fields": [
      {"name": "Severity", "value": "MALICIOUS", "inline": true},
      {"name": "Action", "value": "Quarantined", "inline": true},
      {"name": "Host", "value": "web-server-01", "inline": true}
    ],
    "timestamp": "2026-03-21T10:15:32Z"
  }]
}
```

### 配置文件

也可以在 `~/.sd/config.toml` 中配置 webhook：

```toml
[[webhook]]
name = "security-alerts"
url = "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"
format = "slack"
events = ["threat_detected", "ransomware_alert", "file_quarantined"]
min_severity = "suspicious"

[[webhook]]
name = "siem-ingest"
url = "https://siem.example.com/api/v1/alerts"
format = "generic"
secret = "my-hmac-secret"
events = ["threat_detected"]
min_severity = "malicious"
```

::: tip
Webhook 密钥在配置文件中以加密形式存储。建议使用 `sd webhook add --secret` 安全设置密钥，而非直接编辑配置文件。
:::

### 重试机制

webhook 投递失败时采用指数退避重试：

| 重试次数 | 延迟 |
|----------|------|
| 第 1 次重试 | 5 秒 |
| 第 2 次重试 | 30 秒 |
| 第 3 次重试 | 5 分钟 |
| 第 4 次重试 | 30 分钟 |
| （放弃） | 事件记录为不可投递 |

### 后续步骤

- [邮件告警](#email) -- 邮件通知配置
- [定时扫描](#schedule) -- 设置定期扫描任务
- [威胁响应](/zh/sd/quarantine/#remediation) -- 配置自动修复策略
- [守护进程](/zh/sd/realtime/#daemon) -- 带告警功能的后台监控

---

## 邮件告警 {#email}

SD 可以在检测到威胁、扫描完成或发生关键事件时发送邮件通知。邮件告警是对 webhook 的补充，适用于以邮件为主要通信渠道的环境，或需要通知值班人员的场景。

### 用法

```bash
sd email-alert <SUBCOMMAND> [OPTIONS]
```

#### 子命令

| 子命令 | 说明 |
|--------|------|
| `configure` | 设置 SMTP 服务器和收件人 |
| `test` | 发送测试邮件以验证配置 |
| `send` | 手动发送告警邮件 |
| `status` | 显示当前邮件配置状态 |

### 配置邮件

#### 交互式设置

```bash
sd email-alert configure
```

交互式向导会提示输入：

```
SMTP Server: smtp.gmail.com
SMTP Port [587]: 587
Use TLS [yes]: yes
Username: alerts@example.com
Password: ********
From Address [alerts@example.com]: sd@example.com
From Name [SD]: SD Scanner
Recipients (comma-separated): security@example.com, oncall@example.com
Min Severity [suspicious]: malicious
```

#### 命令行配置

```bash
sd email-alert configure \
  --smtp-server smtp.gmail.com \
  --smtp-port 587 \
  --tls true \
  --username alerts@example.com \
  --password "app-password-here" \
  --from "sd@example.com" \
  --from-name "SD Scanner" \
  --to "security@example.com,oncall@example.com" \
  --min-severity malicious
```

#### 配置文件

邮件设置存储在 `~/.sd/config.toml` 中：

```toml
[email]
enabled = true
min_severity = "malicious"    # suspicious | malicious
events = ["threat_detected", "ransomware_alert", "scan_completed"]

[email.smtp]
server = "smtp.gmail.com"
port = 587
tls = true
username = "alerts@example.com"
# 密码以加密形式存储 - 请使用 'sd email-alert configure' 设置

[email.message]
from_address = "sd@example.com"
from_name = "SD Scanner"
recipients = ["security@example.com", "oncall@example.com"]
subject_prefix = "[SD]"
```

::: tip
对于 Gmail，请使用应用专用密码而非账户密码。前往 Google 账号 > 安全性 > 两步验证 > 应用专用密码生成。
:::

### 测试邮件

发送测试邮件以验证配置：

```bash
sd email-alert test
```

```
Sending test email to security@example.com, oncall@example.com...
  SMTP connection:  OK (smtp.gmail.com:587, TLS)
  Authentication:   OK
  Delivery:         OK (Message-ID: <sd-test-a1b2c3@example.com>)

Test email sent successfully.
```

### 手动发送告警

手动触发告警邮件（适用于测试集成或转发检测结果）：

```bash
# 发送关于特定文件的告警
sd email-alert send --file /tmp/suspicious_file --severity malicious \
  --message "Found during incident response investigation"

# 发送扫描摘要
sd email-alert send --scan-report /tmp/scan-results.json
```

### 邮件内容

#### 威胁检测邮件

```
Subject: [SD] MALICIOUS: Win_Trojan_AgentTesla detected on web-server-01

SD Threat Detection Alert
==============================

Host:       web-server-01
Timestamp:  2026-03-21 10:15:32 UTC
Severity:   MALICIOUS

File:       /tmp/payload.exe
SHA-256:    e3b0c44298fc1c149afbf4c8996fb924...
Size:       240 KB
Type:       PE32 executable (GUI) Intel 80386, for MS Windows

Detection:  Win_Trojan_AgentTesla
Engine:     YARA (neo23x0/signature-base)

Action Taken: Quarantined (ID: a1b2c3d4)

---
SD Antivirus Engine | https://sylvode.org/projects/#sd
```

#### 扫描摘要邮件

```
Subject: [SD] Scan Complete: 3 threats found in /home

SD Scan Report
===================

Host:           web-server-01
Scan Path:      /home
Started:        2026-03-21 10:00:00 UTC
Completed:      2026-03-21 10:12:45 UTC
Duration:       12 minutes 45 seconds

Files Scanned:  45,231
Threats Found:  3

Detections:
  1. /home/user/downloads/crack.exe
     Severity: MALICIOUS | Detection: Win_Trojan_Agent
     Action: Quarantined

  2. /home/user/.cache/tmp/loader.sh
     Severity: MALICIOUS | Detection: Linux_Backdoor_Generic
     Action: Quarantined

  3. /home/user/scripts/util.py
     Severity: SUSPICIOUS | Detection: Heuristic_HighEntropy
     Action: Reported

---
SD Antivirus Engine | https://sylvode.org/projects/#sd
```

### 支持的事件

| 事件 | 默认包含 | 说明 |
|------|----------|------|
| `threat_detected` | 是 | 发现恶意或可疑文件 |
| `ransomware_alert` | 是 | 检测到勒索软件行为 |
| `scan_completed` | 否 | 扫描任务完成（仅在发现威胁时） |
| `update_completed` | 否 | 签名更新完成 |
| `update_failed` | 是 | 签名更新失败 |
| `daemon_error` | 是 | 守护进程遇到严重错误 |

配置触发邮件的事件：

```toml
[email]
events = ["threat_detected", "ransomware_alert", "daemon_error"]
```

### 频率限制

防止大规模爆发时邮件泛滥：

```toml
[email.rate_limit]
max_per_hour = 10            # 每小时最大邮件数
digest_mode = true           # 将多个告警合并为一封摘要邮件
digest_interval_mins = 15    # 摘要批处理窗口
```

启用 `digest_mode` 后，同一时间窗口内的告警会合并为一封摘要邮件，而非逐条发送单独通知。

### 查看状态

```bash
sd email-alert status
```

```
Email Alert Status
  Enabled:      true
  SMTP Server:  smtp.gmail.com:587 (TLS)
  From:         sd@example.com
  Recipients:   security@example.com, oncall@example.com
  Min Severity: malicious
  Events:       threat_detected, ransomware_alert, daemon_error
  Last Sent:    2026-03-21 10:15:32 UTC
  Emails Today: 2
```

### 后续步骤

- [Webhook 告警](#webhook) -- 实时 webhook 通知
- [定时扫描](#schedule) -- 自动化定期扫描
- [威胁响应](/zh/sd/quarantine/#remediation) -- 自动修复策略
- [守护进程](/zh/sd/realtime/#daemon) -- 带告警功能的后台防护

---

## 定时扫描 {#schedule}

`sd schedule` 命令管理按预定间隔运行的定期扫描任务。定时扫描是对实时监控的补充，通过对指定目录执行周期性全盘扫描，捕获可能被遗漏或在监控未启用期间引入的威胁。

### 用法

```bash
sd schedule <SUBCOMMAND> [OPTIONS]
```

#### 子命令

| 子命令 | 说明 |
|--------|------|
| `add` | 创建新的定时扫描任务 |
| `remove` | 移除定时扫描任务 |
| `list` | 列出所有定时扫描任务 |
| `status` | 显示定时任务状态，包括上次运行和下次运行时间 |
| `run` | 手动立即触发指定的定时任务 |

### 添加定时扫描

```bash
sd schedule add <PATH> [OPTIONS]
```

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--frequency` | `-f` | `daily` | 扫描频率：`hourly`、`4h`、`12h`、`daily`、`weekly` |
| `--name` | `-n` | 自动生成 | 该任务的可读名称 |
| `--recursive` | `-r` | `true` | 递归扫描子目录 |
| `--auto-quarantine` | `-q` | `false` | 自动隔离检测到的威胁 |
| `--exclude` | `-e` | | 排除的 glob 模式（可重复指定） |
| `--notify` | | `true` | 检测到威胁时发送告警 |
| `--time` | `-t` | 随机 | 首选启动时间（HH:MM，24 小时制） |
| `--day` | `-d` | `monday` | 每周扫描的执行日 |

#### 频率选项

| 频率 | 间隔 | 使用场景 |
|------|------|----------|
| `hourly` | 每 60 分钟 | 高风险目录（上传目录、临时目录） |
| `4h` | 每 4 小时 | 共享目录、Web 根目录 |
| `12h` | 每 12 小时 | 用户主目录 |
| `daily` | 每 24 小时 | 通用全盘扫描 |
| `weekly` | 每 7 天 | 低风险归档目录、备份验证 |

#### 示例

```bash
# 每天扫描主目录
sd schedule add /home --frequency daily --name "home-daily"

# 每小时扫描上传目录并自动隔离
sd schedule add /var/www/uploads --frequency hourly --auto-quarantine \
  --name "uploads-hourly"

# 每周全盘扫描，排除大型媒体文件
sd schedule add / --frequency weekly --name "full-weekly" \
  --exclude "*.iso" --exclude "*.vmdk" --exclude "/proc/*" --exclude "/sys/*"

# 每 4 小时扫描临时目录
sd schedule add /tmp --frequency 4h --auto-quarantine --name "tmp-4h"

# 每天在指定时间扫描
sd schedule add /home --frequency daily --time 02:00 --name "home-nightly"

# 每周日扫描
sd schedule add /var/www --frequency weekly --day sunday --time 03:00 \
  --name "webroot-weekly"
```

### 列出定时扫描

```bash
sd schedule list
```

```
Scheduled Scan Jobs (4)

Name              Path              Frequency  Auto-Q  Next Run
home-daily        /home             daily      no      2026-03-22 02:00
uploads-hourly    /var/www/uploads  hourly     yes     2026-03-21 11:00
tmp-4h            /tmp              4h         yes     2026-03-21 14:00
full-weekly       /                 weekly     no      2026-03-23 03:00 (Sun)
```

### 查看任务状态

```bash
sd schedule status
```

```
Scheduled Scan Status

Name              Last Run              Duration  Files    Threats  Status
home-daily        2026-03-21 02:00:12   8m 32s    45,231   0        clean
uploads-hourly    2026-03-21 10:00:05   45s       1,247    1        threats found
tmp-4h            2026-03-21 10:00:08   2m 12s    3,891    0        clean
full-weekly       2026-03-16 03:00:00   1h 22m    892,451  3        threats found
```

查看指定任务的详细状态：

```bash
sd schedule status home-daily
```

```
Job: home-daily
  Path:           /home
  Frequency:      daily (every 24h)
  Preferred Time: 02:00
  Auto-Quarantine: no
  Recursive:      yes
  Excludes:       (none)

  Last Run:       2026-03-21 02:00:12 UTC
  Duration:       8 minutes 32 seconds
  Files Scanned:  45,231
  Threats Found:  0
  Result:         Clean

  Next Run:       2026-03-22 02:00 UTC
  Total Runs:     47
  Total Threats:  3 (across all runs)
```

### 移除定时扫描

```bash
# 按名称移除
sd schedule remove home-daily

# 移除所有定时扫描
sd schedule remove --all
```

### 手动触发扫描

无需等待下一个间隔，立即运行指定的定时任务：

```bash
sd schedule run home-daily
```

此操作会使用所有已配置的选项（隔离、排除、通知）执行扫描，并更新该任务的最近运行时间戳。

### 调度机制

SD 使用内部调度器，而非系统 cron。调度器作为守护进程的一部分运行：

```
sd daemon start
  └── 调度器线程
        ├── 每 60 秒检查任务间隔
        ├── 间隔到期时启动扫描任务
        ├── 将结果序列化到 ~/.sd/schedule/
        └── 完成后发送通知
```

::: warning
定时扫描仅在守护进程运行时执行。如果守护进程停止，错过的扫描将在下次守护进程启动时运行。使用 `sd daemon start` 确保调度持续运行。
:::

### 配置文件

定时任务持久化存储在 `~/.sd/schedule.json` 中，也可以在 `config.toml` 中定义：

```toml
[[schedule]]
name = "home-daily"
path = "/home"
frequency = "daily"
time = "02:00"
recursive = true
auto_quarantine = false
notify = true

[[schedule]]
name = "uploads-hourly"
path = "/var/www/uploads"
frequency = "hourly"
recursive = true
auto_quarantine = true
notify = true
exclude = ["*.tmp", "*.log"]

[[schedule]]
name = "full-weekly"
path = "/"
frequency = "weekly"
day = "sunday"
time = "03:00"
recursive = true
auto_quarantine = false
notify = true
exclude = ["*.iso", "*.vmdk", "/proc/*", "/sys/*", "/dev/*"]
```

### 扫描报告

每次定时扫描会生成报告，存储在 `~/.sd/reports/`：

```bash
# 查看指定任务的最新报告
sd schedule report home-daily

# 导出报告为 JSON
sd schedule report home-daily --json > report.json

# 列出所有报告
sd schedule report --list
```

::: tip
将定时扫描与邮件告警结合使用，可自动接收扫描报告。在邮件事件中配置 `scan_completed` 即可在每次定时扫描后收到摘要。
:::

### 后续步骤

- [Webhook 告警](#webhook) -- 定时扫描发现威胁时获取通知
- [邮件告警](#email) -- 接收定时扫描的邮件报告
- [守护进程](/zh/sd/realtime/#daemon) -- 定时扫描执行的必要条件
- [威胁响应](/zh/sd/quarantine/#remediation) -- 配置发现威胁时的处理方式
