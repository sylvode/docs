---
title: 隔离区管理
description: 管理隔离的威胁文件，使用 AES-256-GCM 加密保险库，恢复文件并查看隔离统计信息。
---
# 隔离区管理

当 SD 检测到威胁时，可以将文件隔离到加密的隔离保险库中。被隔离的文件使用 AES-256-GCM 加密、重命名，并移动到一个安全目录中，防止被意外执行。所有原始元数据均被保留，用于取证分析。

## 隔离工作原理

```
检测到威胁
  1. 生成随机 AES-256-GCM 密钥
  2. 加密文件内容
  3. 将加密数据存入 vault.bin
  4. 以 JSON 格式保存元数据（原始路径、哈希、检测信息）
  5. 从磁盘删除原始文件
  6. 记录隔离事件日志
```

隔离保险库存储在 `~/.sd/quarantine/`：

```
~/.sd/quarantine/
  vault.bin                    # 加密文件存储（仅追加）
  index.json                   # 隔离索引及元数据
  entries/
    a1b2c3d4.json             # 单条隔离记录元数据
    e5f6g7h8.json
```

每条隔离记录包含：

```json
{
  "id": "a1b2c3d4",
  "original_path": "/tmp/payload.exe",
  "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
  "file_size": 245760,
  "detection": {
    "engine": "yara",
    "rule": "Win_Trojan_AgentTesla",
    "severity": "malicious"
  },
  "quarantined_at": "2026-03-21T10:15:32Z",
  "vault_offset": 1048576,
  "vault_length": 245792
}
```

::: tip
隔离保险库使用认证加密（AES-256-GCM），既能防止被隔离的恶意软件被意外执行，也能防止证据被篡改。
:::

## 列出隔离文件

```bash
sd quarantine list [OPTIONS]
```

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--json` | | `false` | 以 JSON 格式输出 |
| `--sort` | `-s` | `date` | 排序方式：`date`、`name`、`size`、`severity` |
| `--filter` | `-f` | | 按严重级别过滤：`malicious`、`suspicious` |
| `--limit` | `-n` | all | 最大显示条目数 |

### 示例

```bash
sd quarantine list
```

```
Quarantine Vault (4 entries, 1.2 MB)

ID        Date                 Size     Severity   Detection              Original Path
a1b2c3d4  2026-03-21 10:15:32  240 KB   malicious  Win_Trojan_AgentTesla  /tmp/payload.exe
e5f6g7h8  2026-03-20 14:22:01  512 KB   malicious  Ransom_LockBit3       /home/user/doc.pdf.lockbit
c9d0e1f2  2026-03-19 09:45:18  32 KB    suspicious  Suspicious_Script     /var/www/upload/shell.php
b3a4c5d6  2026-03-18 16:30:55  384 KB   malicious  SHA256_Match          /tmp/dropper.bin
```

## 恢复文件

将隔离的文件恢复到原始位置或指定路径：

```bash
sd quarantine restore <ID> [OPTIONS]
```

| 参数 | 缩写 | 默认值 | 说明 |
|------|------|--------|------|
| `--to` | `-t` | 原始路径 | 恢复到其他位置 |
| `--force` | `-f` | `false` | 如果目标文件存在则覆盖 |

::: warning
恢复隔离文件会将已知的恶意或可疑文件重新放回磁盘。仅在确认为误报或需要在隔离环境中进行分析时才恢复文件。
:::

### 示例

```bash
# 恢复到原始位置
sd quarantine restore a1b2c3d4

# 恢复到指定目录进行分析
sd quarantine restore a1b2c3d4 --to /tmp/analysis/

# 如果目标文件存在则强制覆盖
sd quarantine restore a1b2c3d4 --to /tmp/analysis/ --force
```

## 删除隔离文件

永久删除隔离条目：

```bash
# 删除单条记录
sd quarantine delete <ID>

# 删除所有记录
sd quarantine delete-all

# 删除 30 天前的记录
sd quarantine delete --older-than 30d

# 删除指定严重级别的所有记录
sd quarantine delete --filter malicious
```

删除时，加密数据会先被全零覆盖，然后从保险库中移除。

::: warning
删除操作不可逆。加密文件数据和元数据在删除后无法恢复。建议在删除前导出存档。
:::

## 隔离统计

查看隔离保险库的汇总统计信息：

```bash
sd quarantine stats
```

```
Quarantine Statistics
  Total entries:       47
  Total size:          28.4 MB (encrypted)
  Oldest entry:        2026-02-15
  Newest entry:        2026-03-21

  By severity:
    Malicious:         31 (65.9%)
    Suspicious:        16 (34.1%)

  By detection engine:
    YARA rules:        22 (46.8%)
    Hash match:        15 (31.9%)
    Heuristic:          7 (14.9%)
    Ransomware:         3 (6.4%)

  Top detections:
    Win_Trojan_Agent    8 entries
    Ransom_LockBit3     5 entries
    SHA256_Match        5 entries
    Suspicious_Script   4 entries
```

## 自动隔离

在扫描或监控期间启用自动隔离：

```bash
# 扫描时自动隔离
sd scan /tmp --auto-quarantine

# 监控时自动隔离
sd monitor --auto-quarantine /home /tmp

# 守护进程自动隔离
sd daemon start --auto-quarantine
```

或在配置中设为默认策略：

```toml
[policy]
on_malicious = "quarantine"
on_suspicious = "report"
```

## 导出隔离数据

导出隔离元数据用于报告或 SIEM 集成：

```bash
# 导出所有元数据为 JSON
sd quarantine list --json > quarantine_report.json

# 导出统计信息为 JSON
sd quarantine stats --json > quarantine_stats.json
```

## 后续步骤

- [威胁响应](#remediation) -- 配置隔离之外的响应策略
- [文件监控](/zh/sd/realtime/#monitor) -- 带自动隔离的实时防护
- [Webhook 告警](/zh/sd/alerts/#webhook) -- 文件隔离时获取通知
- [威胁情报](/zh/sd/signatures/) -- 签名数据库概览

---

## 威胁响应 {#remediation}

SD 的修复引擎提供超越简单检测的自动化威胁响应能力。当识别到威胁时，引擎可以根据配置的策略采取从日志记录到完全网络隔离的逐级响应措施。

### 响应类型

| 动作 | 说明 | 可逆 | 需要 Root |
|------|------|------|-----------|
| **Report** | 记录检测结果并继续，不对文件采取任何操作。 | 不适用 | 否 |
| **Quarantine** | 加密文件并移入隔离保险库。 | 是 | 否 |
| **Block** | 通过 fanotify 拒绝文件访问/执行（仅限 Linux 实时监控）。 | 是 | 是 |
| **Kill** | 终止创建或正在使用恶意文件的进程。 | 否 | 是 |
| **Clean** | 从文件中移除恶意内容但保留原文件（如从 Office 文档中移除宏）。 | 部分 | 否 |
| **Delete** | 从磁盘永久删除恶意文件。 | 否 | 否 |
| **Isolate** | 使用防火墙规则阻断该机器的所有网络访问。 | 是 | 是 |
| **Blocklist** | 将文件哈希添加到本地黑名单供后续扫描使用。 | 是 | 否 |

### 策略配置

#### 使用 sd policy 命令

```bash
# 查看当前策略
sd policy show

# 设置恶意检测的响应策略
sd policy set on_malicious quarantine

# 设置可疑检测的响应策略
sd policy set on_suspicious report

# 重置为默认值
sd policy reset
```

#### 输出示例

```bash
sd policy show
```

```
Threat Response Policy
  on_malicious:    quarantine
  on_suspicious:   report
  blocklist_auto:  true
  notify_webhook:  true
  notify_email:    false
  clean_persistence: true
  network_isolate:   false
```

#### 配置文件

在 `~/.sd/config.toml` 中设置策略：

```toml
[policy]
on_malicious = "quarantine"     # report | quarantine | block | kill | clean | delete
on_suspicious = "report"        # report | quarantine | block
blocklist_auto = true           # 自动将恶意哈希添加到本地黑名单
clean_persistence = true        # 检测到恶意软件时清理持久化机制
network_isolate = false         # 对严重威胁启用网络隔离

[policy.notify]
webhook = true
email = false

[policy.escalation]
# 同一威胁再次出现时升级为更强的响应措施
enabled = true
max_reappearances = 3
escalate_to = "delete"
```

::: tip
`on_malicious` 和 `on_suspicious` 策略接受不同的动作集。`kill` 和 `delete` 等破坏性动作仅适用于 `on_malicious`。
:::

### 持久化清理

启用 `clean_persistence` 后，SD 会扫描并移除恶意软件可能安装的持久化机制。此操作在隔离或删除威胁后自动执行。

#### Linux 持久化点

| 位置 | 技术手段 | 清理操作 |
|------|----------|----------|
| `/etc/cron.d/`、`/var/spool/cron/` | Cron 任务 | 移除恶意 cron 条目 |
| `/etc/systemd/system/` | systemd 服务 | 禁用并移除恶意单元 |
| `~/.config/systemd/user/` | 用户 systemd 服务 | 禁用并移除 |
| `~/.bashrc`、`~/.profile` | Shell RC 注入 | 移除注入的行 |
| `~/.ssh/authorized_keys` | SSH 后门密钥 | 移除未授权的密钥 |
| `/etc/ld.so.preload` | LD_PRELOAD 劫持 | 移除恶意预加载条目 |
| `/etc/init.d/` | SysV 初始化脚本 | 移除恶意脚本 |

#### macOS 持久化点

| 位置 | 技术手段 | 清理操作 |
|------|----------|----------|
| `~/Library/LaunchAgents/` | LaunchAgent plist | 卸载并移除 |
| `/Library/LaunchDaemons/` | LaunchDaemon plist | 卸载并移除 |
| `~/Library/Application Support/` | 登录项 | 移除恶意项目 |
| `/Library/StartupItems/` | 启动项 | 移除 |
| `~/.zshrc`、`~/.bash_profile` | Shell RC 注入 | 移除注入的行 |
| Keychain | Keychain 滥用 | 告警（不自动清理） |

#### Windows 持久化点

| 位置 | 技术手段 | 清理操作 |
|------|----------|----------|
| `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` | 注册表 Run 键 | 移除恶意值 |
| `HKLM\SYSTEM\CurrentControlSet\Services` | 恶意服务 | 停止、禁用并移除 |
| `Startup` 文件夹 | 启动快捷方式 | 移除恶意快捷方式 |
| Task Scheduler | 计划任务 | 删除恶意任务 |
| WMI Subscriptions | WMI 事件消费者 | 移除恶意订阅 |

::: warning
持久化清理会修改系统配置文件和注册表项。每次操作后请检查 `~/.sd/remediation.log` 中的清理日志，确认仅移除了恶意条目。
:::

### 网络隔离

对于严重威胁（活跃勒索软件、数据外泄），SD 可以将机器从网络中隔离：

#### Linux (iptables)

```bash
# SD 在隔离时自动添加这些规则
iptables -I OUTPUT -j DROP
iptables -I INPUT -j DROP
iptables -I OUTPUT -d 127.0.0.1 -j ACCEPT
iptables -I INPUT -s 127.0.0.1 -j ACCEPT
```

#### macOS (pf)

```bash
# SD 配置 pf 规则
echo "block all" | pfctl -f -
echo "pass on lo0" | pfctl -f -
pfctl -e
```

解除隔离：

```bash
sd isolate lift
```

::: warning
网络隔离会阻断所有网络流量，包括 SSH。在启用自动网络隔离前，请确保有物理或带外控制台访问方式。
:::

### 修复日志

所有修复操作都记录在 `~/.sd/remediation.log` 中：

```json
{
  "timestamp": "2026-03-21T10:15:32Z",
  "threat_id": "a1b2c3d4",
  "file": "/tmp/payload.exe",
  "detection": "Win_Trojan_AgentTesla",
  "severity": "malicious",
  "actions_taken": [
    {"action": "quarantine", "status": "success"},
    {"action": "blocklist", "status": "success"},
    {"action": "clean_persistence", "status": "success", "items_removed": 2}
  ]
}
```

### 示例

```bash
# 为服务器设置激进策略
sd policy set on_malicious kill
sd policy set on_suspicious quarantine

# 为工作站设置保守策略
sd policy set on_malicious quarantine
sd policy set on_suspicious report

# 扫描时指定修复方式
sd scan /tmp --on-malicious delete --on-suspicious quarantine

# 检查并解除网络隔离
sd isolate status
sd isolate lift

# 查看修复历史
sd remediation log --last 50
sd remediation log --json > remediation_export.json
```

### 后续步骤

- [隔离区管理](/zh/sd/quarantine/) -- 管理隔离文件
- [勒索软件防护](/zh/sd/realtime/#ransomware) -- 专项勒索软件响应
- [Webhook 告警](/zh/sd/alerts/#webhook) -- 修复操作通知
- [邮件告警](/zh/sd/alerts/#email) -- 威胁邮件通知
