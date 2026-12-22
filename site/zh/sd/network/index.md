---
title: 网络防护
---

# 网络防护

---

## 广告与恶意域名拦截 {#adblock}

SD 内置了广告拦截引擎，通过向系统 hosts 文件（Linux/macOS 为 `/etc/hosts`，Windows 为 `C:\Windows\System32\drivers\etc\hosts`）写入条目，在 DNS 层面拦截广告、追踪器和已知恶意域名。过滤列表存储在 `~/.sd/adblock/` 目录下，同时支持 Adblock Plus (ABP) 语法和 hosts 文件格式。

### 工作原理

启用广告拦截后，SD 会：

1. 下载已配置的过滤列表（EasyList、abuse.ch URLhaus 等）
2. 解析 ABP 规则（`||domain.com^`）和 hosts 条目（`0.0.0.0 domain.com`）
3. 将所有被拦截的域名写入系统 hosts 文件，指向 `0.0.0.0`
4. 将每个被拦截的域名查询记录到 `~/.sd/adblock/blocked_log.jsonl`

::: tip
如需完整的 DNS 级过滤与上游转发功能，可将广告拦截与 [DNS 代理](#dns-proxy)结合使用。DNS 代理将广告拦截规则、IOC 域名源和自定义黑名单整合在一个解析器中。
:::

### 命令

#### 启用防护

下载过滤列表并通过 hosts 文件安装 DNS 拦截。需要 root/管理员权限。

```bash
sudo sd adblock enable
```

输出：

```
>>> Enabling adblock protection...
  Loaded 4 lists (128432 rules)
success: Adblock enabled: 95211 domains blocked via /etc/hosts
  Lists: ["easylist", "easyprivacy", "urlhaus-domains", "malware-domains"]
  Log: /home/user/.sd/adblock/blocked_log.jsonl
```

#### 禁用防护

从 hosts 文件中移除所有 SD 条目。凭据和缓存的列表会被保留。

```bash
sudo sd adblock disable
```

#### 同步过滤列表

强制重新下载所有已配置的过滤列表。如果广告拦截当前已启用，hosts 文件会自动使用最新规则更新。

```bash
sudo sd adblock sync
```

#### 查看统计信息

显示当前状态、已加载的列表、规则数量和拦截日志大小。

```bash
sd adblock stats
```

输出：

```
Adblock Engine Statistics
  Status:        ENABLED
  Lists loaded:  4
  Total rules:   128432
  Cache dir:     /home/user/.sd/adblock
  Last sync:     2026-03-20T14:30:00Z
  Blocked log:   1842 entries

  - easylist
  - easyprivacy
  - urlhaus-domains
  - malware-domains
```

#### 检查 URL 或域名

测试特定 URL 或域名是否被当前过滤列表拦截。

```bash
sd adblock check ads.example.com
sd adblock check https://tracker.analytics.io/pixel.js
```

如果域名未包含协议前缀，SD 会自动添加 `https://`。

输出：

```
BLOCKED ads.example.com -> Ads
```

或：

```
ALLOWED docs.example.com
```

#### 查看拦截日志

显示持久化 JSONL 日志中的最近拦截记录。`--count` 参数控制显示条数（默认：50）。

```bash
sd adblock log
sd adblock log --count 100
```

每条日志包含时间戳、域名、URL、分类和来源。

#### 添加自定义过滤列表

通过名称和 URL 添加第三方或自定义过滤列表。`--category` 参数用于分类（默认：`unknown`）。

可用分类：`ads`、`tracking`、`malware`、`social`。

```bash
sd adblock add my-blocklist https://example.com/blocklist.txt --category malware
```

#### 移除过滤列表

按名称移除之前添加的过滤列表。

```bash
sd adblock remove my-blocklist
```

### 默认过滤列表

SD 内置以下过滤源：

| 列表 | 分类 | 说明 |
|------|------|------|
| EasyList | 广告 | 社区维护的广告过滤列表 |
| EasyPrivacy | 追踪 | 追踪器和浏览器指纹防护 |
| URLhaus Domains | 恶意软件 | abuse.ch 恶意 URL 域名 |
| Malware Domains | 恶意软件 | 已知恶意软件分发域名 |

### 过滤列表格式

自定义列表可以使用 Adblock Plus (ABP) 语法或 hosts 文件格式：

**ABP 格式：**

```
||ads.example.com^
||tracker.analytics.io^
```

**Hosts 格式：**

```
0.0.0.0 ads.example.com
127.0.0.1 tracker.analytics.io
```

以 `!`、`#` 或 `[` 开头的行被视为注释并忽略。

### 数据目录结构

```
~/.sd/adblock/
  enabled           # 标志文件（广告拦截启用时存在）
  config.json       # 源列表配置
  blocked_log.jsonl # 持久化拦截日志
  lists/            # 缓存的过滤列表文件
```

::: warning
启用和禁用广告拦截会修改系统 hosts 文件。请始终使用 `sd adblock disable` 来清除条目，而不要手动编辑 hosts 文件。此命令需要 root/管理员权限。
:::

### 使用示例

**完整配置流程：**

```bash
# 使用默认列表启用
sudo sd adblock enable

# 添加自定义恶意软件黑名单
sd adblock add threatfox-domains https://threatfox.abuse.ch/export/hostfile/ --category malware

# 重新同步以下载新列表
sudo sd adblock sync

# 验证已知恶意域名已被拦截
sd adblock check malware-c2.example.com

# 查看统计信息
sd adblock stats

# 查看最近的拦截记录
sd adblock log --count 20
```

**禁用并清理：**

```bash
sudo sd adblock disable
```

### 后续步骤

- 设置 [DNS 代理](#dns-proxy) 以获得完整的 DNS 级过滤与上游转发功能
- 配置 [Webhook 告警](../alerts/) 以在域名被拦截时收到通知
- 查阅 [CLI 参考](/zh/sd/cli/) 获取完整命令列表

---

## DNS 代理 {#dns-proxy}

`sd dns-proxy` 命令启动一个本地 DNS 代理服务器，在将查询转发到上游解析器之前，通过三个引擎进行拦截过滤：

1. **广告拦截引擎** -- 根据过滤列表拦截广告、追踪器和恶意域名
2. **IOC 域名源** -- 根据威胁情报的失陷指标拦截域名
3. **自定义 DNS 黑名单** -- 根据用户自定义列表拦截域名

匹配任何过滤规则的查询将返回 `0.0.0.0`（NXDOMAIN）。其他所有查询将转发到配置的上游 DNS 服务器。每个查询及其解析状态都会记录到 JSONL 文件中。

### 快速开始

```bash
# 使用默认配置启动 DNS 代理（监听 127.0.0.1:53，上游 8.8.8.8:53）
sudo sd dns-proxy
```

::: tip
代理默认监听 53 端口，需要 root 权限。如需非特权测试，可使用高位端口，如 `--listen 127.0.0.1:5353`。
:::

### 命令选项

```bash
sd dns-proxy [OPTIONS]
```

| 选项 | 默认值 | 说明 |
|------|--------|------|
| `--listen` | `127.0.0.1:53` | 监听地址和端口 |
| `--upstream` | `8.8.8.8:53` | 上游 DNS 服务器，用于转发未被拦截的查询 |
| `--log-path` | `/tmp/sd-dns.log` | JSONL 查询日志文件路径 |

### 使用示例

#### 基本用法

使用默认地址启动代理，以 Google DNS 作为上游：

```bash
sudo sd dns-proxy
```

输出：

```
>>> Starting DNS proxy (listen=127.0.0.1:53, upstream=8.8.8.8:53, log=/tmp/sd-dns.log)
>>> Filter engines: adblock + dns_blocklist + ioc_domains
>>> Press Ctrl+C to stop.
```

#### 自定义监听地址和上游

使用 Cloudflare DNS 作为上游并监听自定义端口：

```bash
sudo sd dns-proxy --listen 127.0.0.1:5353 --upstream 1.1.1.1:53
```

#### 自定义日志路径

将查询日志写入指定位置：

```bash
sudo sd dns-proxy --log-path /var/log/sd/dns-queries.jsonl
```

#### 与广告拦截结合使用

DNS 代理会自动从 `~/.sd/adblock/` 加载广告拦截过滤列表。为获得最佳覆盖范围：

```bash
# 步骤 1：启用并同步广告拦截列表
sudo sd adblock enable
sd adblock sync

# 步骤 2：启动 DNS 代理（自动加载广告拦截规则）
sudo sd dns-proxy
```

代理读取与 `sd adblock` 相同的缓存过滤列表。通过 `sd adblock add` 添加的任何列表在重启代理后自动生效。

### 配置系统使用代理

#### Linux (systemd-resolved)

编辑 `/etc/systemd/resolved.conf`：

```ini
[Resolve]
DNS=127.0.0.1
```

然后重启：

```bash
sudo systemctl restart systemd-resolved
```

#### Linux (resolv.conf)

```bash
echo "nameserver 127.0.0.1" | sudo tee /etc/resolv.conf
```

#### macOS

```bash
sudo networksetup -setdnsservers Wi-Fi 127.0.0.1
```

恢复默认设置：

```bash
sudo networksetup -setdnsservers Wi-Fi empty
```

::: warning
将所有 DNS 流量重定向到本地代理意味着，如果代理停止运行，DNS 解析将会失败，直到你恢复原始设置或重启代理。
:::

### 日志格式

DNS 代理将 JSONL（每行一个 JSON 对象）写入配置的日志路径。每条记录包含：

```json
{
  "timestamp": "2026-03-20T14:30:00.123Z",
  "query": "ads.example.com",
  "type": "A",
  "action": "blocked",
  "filter": "adblock",
  "upstream_ms": null
}
```

```json
{
  "timestamp": "2026-03-20T14:30:00.456Z",
  "query": "docs.example.com",
  "type": "A",
  "action": "forwarded",
  "filter": null,
  "upstream_ms": 12
}
```

| 字段 | 说明 |
|------|------|
| `timestamp` | 查询的 ISO 8601 时间戳 |
| `query` | 查询的域名 |
| `type` | DNS 记录类型（A、AAAA、CNAME 等） |
| `action` | `blocked`（已拦截）或 `forwarded`（已转发） |
| `filter` | 匹配的过滤器：`adblock`、`ioc`、`blocklist` 或 `null` |
| `upstream_ms` | 到上游 DNS 的往返时间（被拦截时为 null） |

### 架构

```
Client DNS Query (port 53)
        |
        v
  +------------------+
  |  sd dns-proxy     |
  |                  |
  |  1. Adblock      |---> blocked? --> respond 0.0.0.0
  |  2. IOC domains  |---> blocked? --> respond 0.0.0.0
  |  3. DNS blocklist |---> blocked? --> respond 0.0.0.0
  |                  |
  |  Not blocked:    |
  |  Forward to      |---> upstream DNS (e.g. 8.8.8.8)
  |  upstream         |<--- response
  |                  |
  |  Log to JSONL    |
  +------------------+
        |
        v
  Client receives response
```

### 作为服务运行

要将 DNS 代理作为持久化 systemd 服务运行：

```bash
# 创建 systemd 单元文件
sudo tee /etc/systemd/system/sd-dns.service << 'EOF'
[Unit]
Description=SD DNS Proxy
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/sd dns-proxy --listen 127.0.0.1:53 --upstream 8.8.8.8:53 --log-path /var/log/sd/dns-queries.jsonl
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

# 启用并启动
sudo systemctl daemon-reload
sudo systemctl enable --now sd-dns
```

::: tip
如需完全托管的后台运行体验，可以考虑使用 `sd daemon`，它集成了实时文件监控、自动签名更新，并可扩展包含 DNS 代理功能。
:::

### 后续步骤

- 配置[广告拦截过滤列表](#adblock)以获得全面的域名拦截
- 设置[实时监控](../realtime/)以在 DNS 过滤之外提供文件系统防护
- 查阅[配置参考](/zh/sd/configuration/#reference)了解代理相关设置
